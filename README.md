# Galgame - Retro 2D Shooter Game

A classic-style vertical scrolling shooter game with leaderboard functionality, built with FastAPI backend and vanilla JavaScript frontend.

![Game Status](https://img.shields.io/badge/status-active-success)
![Python](https://img.shields.io/badge/python-3.9+-blue)
![FastAPI](https://img.shields.io/badge/FastAPI-0.109+-green)
![License](https://img.shields.io/badge/license-MIT-blue)

## 🎮 Features

- **Classic Arcade Gameplay**: Vertical scrolling shooter with enemy waves, boss battles, and power-ups
- **Multiple Difficulty Levels**: Easy, Normal, and Hard modes
- **Leaderboard System**: Persistent score tracking with SQLite database
- **Responsive Design**: Clean, retro-styled interface
- **RESTful API**: Well-documented API endpoints for score management
- **Real-time Validation**: Server-side score validation to prevent cheating

## 🛠️ Tech Stack

### Backend
- **FastAPI** (0.109.0): Modern, fast web framework for building APIs
- **Uvicorn** (0.27.0): ASGI server for running FastAPI applications
- **SQLite**: Lightweight, serverless database for score storage
- **Pydantic** (2.5.3): Data validation using Python type annotations
- **Jinja2** (3.1.3): Template engine for HTML rendering

### Frontend
- **Vanilla JavaScript**: Pure JavaScript for game logic and interactions
- **HTML5 Canvas**: For game rendering
- **CSS3**: Styling with responsive design

## 📋 Prerequisites

- Python 3.9 or higher
- pip (Python package manager)
- Virtual environment (recommended)

## 🚀 Installation

### 1. Clone the Repository

```bash
git clone <repository-url>
cd claude_team_test
```

### 2. Create Virtual Environment

**Linux/macOS:**
```bash
python3 -m venv .venv
source .venv/bin/activate
```

**Windows:**
```bash
python -m venv .venv
.venv\Scripts\activate
```

### 3. Install Dependencies

```bash
pip install -r requirements.txt
```

For development, also install development dependencies:
```bash
pip install -r requirements-dev.txt
```

### 4. Verify Installation

```bash
python -c "import fastapi; print(fastapi.__version__)"
```

## 🎯 Running the Application

### Development Mode

Start the development server with auto-reload:

```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### Production Mode

For production deployment:

```bash
uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 4
```

### Access the Application

- **Game Interface**: http://localhost:8000/
- **API Documentation**: http://localhost:8000/docs
- **Alternative API Docs**: http://localhost:8000/redoc
- **Health Check**: http://localhost:8000/health

## 📚 API Documentation

### Base URL
```
http://localhost:8000
```

### Endpoints

#### Game Pages

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/` | Main index page |
| GET | `/game` | Game page (accepts `player_name` and `difficulty` query params) |
| POST | `/game` | Start game with form data |
| GET | `/rankings` | Leaderboard page |

#### API Endpoints

##### Get Rankings
```http
GET /api/ranking?difficulty=normal&limit=10
```

**Query Parameters:**
- `difficulty` (optional): Filter by difficulty level (`easy`, `normal`, `hard`)
- `limit` (optional): Number of results to return (1-100, default: 100)

**Response:**
```json
[
  {
    "player_name": "PLAYER1",
    "score": 15000,
    "stage": 5,
    "difficulty": "normal",
    "played_at": "2024-01-15T10:30:00"
  }
]
```

##### Submit Score
```http
POST /api/score
Content-Type: application/json

{
  "player_name": "PLAYER1",
  "score": 15000,
  "stage": 5,
  "difficulty": "normal"
}
```

**Response:**
```json
{
  "success": true,
  "score_id": 123,
  "message": "Score submitted successfully"
}
```

##### Health Check
```http
GET /api/health
```

**Response:**
```json
{
  "status": "healthy",
  "service": "galgame-api"
}
```

## 📁 Project Structure

```
claude_team_test/
├── app/
│   ├── __init__.py
│   ├── main.py              # FastAPI application setup
│   ├── database.py          # SQLite database operations
│   ├── models.py            # Pydantic models for validation
│   ├── routers/
│   │   ├── __init__.py
│   │   ├── api.py          # API endpoints
│   │   └── game.py         # Game page routes
│   └── templates/
│       ├── base.html       # Base template
│       ├── index.html      # Home page
│       ├── game.html       # Game interface
│       └── rankings.html   # Leaderboard page
├── static/
│   ├── css/
│   │   └── style.css       # Game styles
│   ├── js/
│   │   ├── main.js         # Game initialization
│   │   ├── game.js         # Core game logic
│   │   ├── player.js       # Player controls
│   │   ├── enemy.js        # Enemy behavior
│   │   ├── boss.js         # Boss battles
│   │   ├── bullet.js       # Projectile system
│   │   ├── collision.js    # Collision detection
│   │   ├── effects.js      # Visual effects
│   │   ├── powerup.js      # Power-up system
│   │   ├── difficulty.js   # Difficulty settings
│   │   ├── stage.js        # Stage progression
│   │   ├── renderer.js     # Canvas rendering
│   │   ├── sprite_loader.js # Asset loading
│   │   └── sound.js        # Audio system
│   ├── sprites/
│   │   ├── player.png
│   │   ├── enemy.png
│   │   ├── boss.png
│   │   ├── projectile.png
│   │   ├── enemy_projectile.png
│   │   ├── powerup.png
│   │   ├── explosion.png
│   │   └── sprite_data.json
│   └── sounds/
├── data/                   # Additional game data
├── requirements.txt        # Production dependencies
├── requirements-dev.txt    # Development dependencies
├── .gitignore             # Git ignore rules
└── README.md              # This file
```

## 🎮 How to Play

1. **Start the Game**: Navigate to http://localhost:8000
2. **Enter Your Name**: Input your player name (max 10 characters)
3. **Select Difficulty**: Choose Easy, Normal, or Hard
4. **Controls**:
   - **Arrow Keys**: Move player ship
   - **Spacebar**: Fire bullets
   - **P**: Pause game
5. **Objective**: Destroy enemies, avoid enemy fire, collect power-ups, and defeat bosses to achieve the highest score!

## 🔧 Development

### Running Tests

```bash
pytest
```

### Code Formatting

```bash
black app/
```

### Linting

```bash
flake8 app/
```

### Type Checking

```bash
mypy app/
```

## 🗄️ Database

The application uses SQLite for data persistence. The database file (`galgame.db`) is automatically created on first run.

### Database Schema

**rankings table:**
```sql
CREATE TABLE rankings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    player_name TEXT NOT NULL,
    score INTEGER NOT NULL,
    stage INTEGER NOT NULL,
    difficulty TEXT NOT NULL,
    played_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
)
```

### Indexes
- `idx_rankings_score`: Optimizes score-based queries
- `idx_rankings_difficulty`: Optimizes difficulty filtering

## 🔒 Security Features

- **Input Validation**: All user inputs are validated using Pydantic models
- **SQL Injection Prevention**: Parameterized queries for database operations
- **XSS Protection**: Template auto-escaping prevents XSS attacks
- **Score Validation**: Server-side validation prevents score manipulation

## 🚀 Deployment

### Using Docker (Recommended)

```dockerfile
FROM python:3.9-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

### Environment Variables

No environment variables are required for basic operation. The following can be optionally configured:

- `DATABASE_URL`: Path to SQLite database (default: `./galgame.db`)
- `HOST`: Server host (default: `0.0.0.0`)
- `PORT`: Server port (default: `8000`)

## 🤝 Contributing

Contributions are welcome! Please follow these guidelines:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Make your changes
4. Run tests and linting
5. Commit your changes (`git commit -m 'Add amazing feature'`)
6. Push to the branch (`git push origin feature/amazing-feature`)
7. Open a Pull Request

## 📝 License

This project is licensed under the MIT License.

## 🙏 Acknowledgments

- Built with [FastAPI](https://fastapi.tiangolo.com/)
- Inspired by classic arcade shooters
- Retro-style graphics and gameplay

## 📧 Support

For issues, questions, or suggestions, please open an issue on the repository.

---

**Enjoy the game! 🎮**
