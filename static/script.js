// Game state
let gameActive = false;
let currentSequence = [];
let currentPos = 0;
let startNumber = null;

// DOM elements
const messageArea = document.getElementById('message-area');
const startBtn = document.getElementById('start-btn');
const resetBtn = document.getElementById('reset-btn');
const startNumberInput = document.getElementById('start-number');
const cards = document.querySelectorAll('.card');

/**
 * Update the message area with feedback
 */
function updateMessage(text, type = 'info') {
    messageArea.innerHTML = `<p>${text}</p>`;
    messageArea.className = 'message-area';
    if (type === 'success') {
        messageArea.classList.add('success');
    } else if (type === 'error') {
        messageArea.classList.add('error');
    }
}

/**
 * Start a new game
 */
async function startGame() {
    const start = parseInt(startNumberInput.value);

    // Validate input
    if (isNaN(start) || start < 1 || start > 9) {
        updateMessage('Please enter a number between 1 and 9!', 'error');
        return;
    }

    try {
        // Call /start endpoint
        const response = await fetch('/start', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            credentials: 'same-origin',
            body: JSON.stringify({ start: start })
        });

        const data = await response.json();

        if (!response.ok || !data.ok) {
            updateMessage(data.error || 'Failed to start game', 'error');
            return;
        }

        // Initialize game state
        gameActive = true;
        startNumber = data.start;
        currentSequence = data.sequence;
        currentPos = data.pos;

        // Shuffle card positions
        const gameBoard = document.querySelector('.game-board');
        const shuffledPositions = data.shuffled_positions;
        const cardElements = Array.from(cards);

        // Clear the game board
        gameBoard.innerHTML = '';

        // Re-append cards in shuffled order
        shuffledPositions.forEach(originalIndex => {
            gameBoard.appendChild(cardElements[originalIndex]);
        });

        // Reset all cards to hidden state
        cards.forEach(card => {
            card.classList.remove('revealed', 'correct', 'wrong');
            card.classList.add('hidden');
        });

        // Reveal the starting number
        const startCard = document.querySelector(`.card[data-number="${start}"]`);
        if (startCard) {
            startCard.classList.remove('hidden');
            startCard.classList.add('revealed', 'correct');
        }

        // Update message with instructions
        const nextExpected = currentSequence[currentPos];
        updateMessage(`Game started! Starting number: ${start} (revealed). Click the next number: ${nextExpected}`);

    } catch (error) {
        console.error('Error starting game:', error);
        updateMessage('Network error. Please try again.', 'error');
    }
}

/**
 * Handle card selection
 */
async function selectCard(cardNumber) {
    // Ignore clicks if game is not active
    if (!gameActive) {
        updateMessage('Please start a game first!', 'error');
        return;
    }

    // Get the card element
    const cardElement = document.querySelector(`.card[data-number="${cardNumber}"]`);

    // Ignore clicks on already revealed cards
    if (cardElement.classList.contains('correct')) {
        return;
    }

    try {
        // Call /select endpoint
        const response = await fetch('/select', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            credentials: 'same-origin',
            body: JSON.stringify({ number: cardNumber })
        });

        const data = await response.json();

        if (!response.ok || !data.ok) {
            updateMessage(data.error || 'Error processing selection', 'error');
            return;
        }

        // Handle different results
        if (data.result === 'correct') {
            // Reveal the card and mark as correct
            cardElement.classList.remove('hidden');
            cardElement.classList.add('revealed', 'correct');

            // Update position
            currentPos = data.pos;

            // Update message with next expected number
            updateMessage(`Correct! Next number: ${data.next_expected}`);

        } else if (data.result === 'finished') {
            // Reveal the final card
            cardElement.classList.remove('hidden');
            cardElement.classList.add('revealed', 'correct');

            // Game completed
            gameActive = false;
            updateMessage(data.message, 'success');

        } else if (data.result === 'wrong') {
            // Show wrong animation
            cardElement.classList.add('wrong');

            // Update message
            updateMessage(data.message, 'error');

            // Reset UI after a short delay
            setTimeout(() => {
                resetGameUI();

                // Update message with next expected number
                const nextExpected = currentSequence[0];
                updateMessage(`Try again! Click the next number: ${nextExpected}`);
            }, 1000);
        }

    } catch (error) {
        console.error('Error selecting card:', error);
        updateMessage('Network error. Please try again.', 'error');
    }
}

/**
 * Reset the game UI (hide all cards except starting number)
 */
function resetGameUI() {
    cards.forEach(card => {
        const cardNumber = parseInt(card.dataset.number);
        card.classList.remove('wrong');

        // Keep starting number revealed, hide others
        if (cardNumber === startNumber) {
            card.classList.remove('hidden');
            card.classList.add('revealed', 'correct');
        } else {
            card.classList.remove('revealed', 'correct');
            card.classList.add('hidden');
        }
    });
    currentPos = 0;
}

/**
 * Reset the entire game (clear session)
 */
async function resetGame() {
    try {
        // Call /reset endpoint
        const response = await fetch('/reset', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            credentials: 'same-origin'
        });

        const data = await response.json();

        if (!response.ok || !data.ok) {
            updateMessage('Error resetting game', 'error');
            return;
        }

        // Reset game state
        gameActive = false;
        currentSequence = [];
        currentPos = 0;
        startNumber = null;

        // Reset UI
        resetGameUI();

        // Update message
        updateMessage('Game reset. Choose a starting number and click Start!');

    } catch (error) {
        console.error('Error resetting game:', error);
        updateMessage('Network error. Please try again.', 'error');
    }
}

// Event listeners
startBtn.addEventListener('click', startGame);
resetBtn.addEventListener('click', resetGame);

// Add click handlers to all cards
cards.forEach(card => {
    card.addEventListener('click', () => {
        const cardNumber = parseInt(card.dataset.number);
        selectCard(cardNumber);
    });
});

// Allow Enter key to start game
startNumberInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        startGame();
    }
});
