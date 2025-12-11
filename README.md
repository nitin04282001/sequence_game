# Sequence Game

A Flask-based web game where players must click numbers in the correct circular sequence.

## Game Rules

1. Choose a starting number S between 1 and 9
2. Click the next 8 numbers in circular order (excluding S)
   - Example: If S=5, the sequence is [6,7,8,9,1,2,3,4]
3. Cards are initially hidden (showing "?")
4. Click the correct number to reveal it
5. Wrong clicks reset your progress (but keep the same starting number)
6. Complete all 8 clicks to win!

## Installation

1. Install dependencies:
```bash
pip install -r requirements.txt
```

2. Run the application:
```bash
python app.py
```

3. Open your browser to `http://127.0.0.1:5000`

## Project Structure

```
sequence_game/
├── app.py              # Flask backend with game logic
├── requirements.txt    # Python dependencies
├── static/
│   ├── style.css      # Styling and animations
│   └── script.js      # Frontend game logic
└── templates/
    └── index.html     # Main game page
```

## Features

- Session-based game state management
- Card flip animations
- Visual feedback for correct/wrong selections
- Responsive design
- RESTful JSON API endpoints
- Secure session handling with Flask sessions

## API Endpoints

- `GET /` - Main game page
- `POST /start` - Initialize game with starting number
- `POST /select` - Submit card selection
- `POST /reset` - Clear game session
