from flask import Flask, render_template, request, session, jsonify
import secrets
import random

app = Flask(__name__)
# Replace with secure random secret for production
app.secret_key = secrets.token_hex(16)

def generate_sequence(start):
    """
    Generate the sequence of 8 numbers following the start number in circular order.
    Example: start=5 -> [6,7,8,9,1,2,3,4]
    """
    sequence = []
    for i in range(1, 9):  # Next 8 numbers
        next_num = ((start - 1 + i) % 9) + 1
        sequence.append(next_num)
    return sequence

def generate_shuffled_positions():
    """
    Generate shuffled positions for the 9 cards.
    Returns a list where index represents the card number (1-9) and value is the position.
    """
    positions = list(range(9))
    random.shuffle(positions)
    return positions

@app.route('/')
def index():
    """Render the main game page."""
    return render_template('index.html')

@app.route('/start', methods=['POST'])
def start_game():
    """
    Initialize a new game with the chosen starting number.
    Expects JSON: { "start": S } where S is between 1 and 9.
    Returns game state: sequence, position, revealed cards, and shuffled positions.
    """
    data = request.get_json()
    
    if not data or 'start' not in data:
        return jsonify({'ok': False, 'error': 'Missing start number'}), 400
    
    start = data['start']
    
    # Validate start number is between 1 and 9
    if not isinstance(start, int) or start < 1 or start > 9:
        return jsonify({'ok': False, 'error': 'Start must be between 1 and 9'}), 400
    
    # Generate the sequence (8 numbers following start in circular order)
    sequence = generate_sequence(start)
    
    # Generate shuffled positions for cards
    shuffled_positions = generate_shuffled_positions()
    
    # Initialize session state
    session['start'] = start
    session['sequence'] = sequence
    session['pos'] = 0  # Current position in sequence
    session['revealed'] = [start]  # Starting number is already revealed
    session['shuffled_positions'] = shuffled_positions
    
    return jsonify({
        'ok': True,
        'start': start,
        'sequence': sequence,
        'pos': 0,
        'revealed': [start],
        'shuffled_positions': shuffled_positions
    })

@app.route('/select', methods=['POST'])
def select_card():
    """
    Handle card selection.
    Expects JSON: { "number": N } where N is the clicked card number.
    Returns result: 'correct', 'wrong', or 'finished'.
    """
    data = request.get_json()
    
    if not data or 'number' not in data:
        return jsonify({'ok': False, 'error': 'Missing number'}), 400
    
    number = data['number']
    
    # Validate number is between 1 and 9
    if not isinstance(number, int) or number < 1 or number > 9:
        return jsonify({'ok': False, 'error': 'Number must be between 1 and 9'}), 400
    
    # Check if game has been started
    if 'sequence' not in session or 'pos' not in session:
        return jsonify({'ok': False, 'error': 'Game not started'}), 400
    
    sequence = session['sequence']
    pos = session['pos']
    revealed = session.get('revealed', [])
    
    # Get the expected number at current position
    expected = sequence[pos]
    
    if number == expected:
        # Correct selection
        revealed.append(number)
        pos += 1
        
        # Update session
        session['pos'] = pos
        session['revealed'] = revealed
        
        # Check if game is finished (all 8 numbers revealed)
        if pos >= len(sequence):
            return jsonify({
                'ok': True,
                'result': 'finished',
                'message': 'Congratulations! You completed the sequence!',
                'revealed': revealed
            })
        else:
            # Return next expected number
            next_expected = sequence[pos]
            return jsonify({
                'ok': True,
                'result': 'correct',
                'next_expected': next_expected,
                'pos': pos,
                'revealed': revealed
            })
    else:
        # Wrong selection - reset progress but keep same starting number and positions
        start = session['start']
        sequence = generate_sequence(start)
        
        session['sequence'] = sequence
        session['pos'] = 0
        session['revealed'] = [start]  # Keep starting number revealed
        
        return jsonify({
            'ok': True,
            'result': 'wrong',
            'message': 'Wrong selection!',
            'expected': expected,
            'revealed': [start]  # Keep starting number revealed
        })

@app.route('/reset', methods=['POST'])
def reset_game():
    """Clear the game session."""
    session.clear()
    return jsonify({'ok': True})

if __name__ == '__main__':
    app.run(debug=True)
