# ⌨️ Typing Practice App

A modern, offline-capable typing practice application with adaptive learning, gamification, and detailed analytics. Designed for learners of all ages to improve typing speed and accuracy through engaging practice sessions.

## ✨ Features

### Core Features
- **Multiple Profiles** - Family members can have separate profiles with independent progress tracking
- **Free Practice Mode** - Type excerpts from books, quotes, and fun facts
- **Adaptive Drill Mode** - Personalized exercises targeting your problem keys
- **Real-time Feedback** - Live WPM/accuracy display and visual keyboard guidance
- **Detailed Analytics** - Track progress, identify error patterns, view improvement graphs
- **Gamification** - Unlock achievements, level up, maintain practice streaks
- **Offline-First** - Works completely offline, no internet required
- **Data Backup** - Automatic backups and data export for safekeeping

### Technical Highlights
- **< 5ms Keystroke Latency** - Ultra-responsive typing interface using Vanilla JavaScript
- **SQLite Database** - All data stored locally with automatic backups
- **REST API** - Clean FastAPI backend with comprehensive endpoints
- **Modern UI** - Responsive design with smooth animations

## 🚀 Quick Start

### Prerequisites
- Python 3.9.6 or higher
- No additional dependencies (SQLite included with Python)

### Installation

1. **Navigate to the app directory:**
   ```bash
   cd /Users/ghassansalloum/Downloads/Development/typing-app
   ```

2. **Activate the virtual environment:**
   ```bash
   source venv/bin/activate
   ```

3. **Start the application:**
   ```bash
   python run.py
   ```

4. **Open your browser:**
   - Navigate to: http://127.0.0.1:8000
   - API documentation: http://127.0.0.1:8000/docs

### First Time Setup

1. **Create a Profile**
   - Click "Select Profile" in the header
   - Enter a name and click "Create Profile"

2. **Initialize Achievements** (one-time)
   - Option 1: Open browser console and run:
     ```javascript
     fetch('http://127.0.0.1:8000/api/achievements/initialize', {method: 'POST'})
     ```
   - Option 2: Visit http://127.0.0.1:8000/docs and use the `/api/achievements/initialize` endpoint

3. **Start Practicing!**
   - Click "Start Practice" to begin a session
   - Type the displayed text
   - View your results and unlock achievements

## 📖 User Guide

### Practice Sessions

**Free Practice Mode:**
- Random excerpts from books, quotes, and fun facts
- No pressure, practice at your own pace
- Builds typing endurance and general skills

**Adaptive Drill Mode:**
- Personalized exercises based on your error patterns
- Targets your specific problem keys and bigrams
- Accelerates improvement in weak areas

### Understanding Your Stats

- **WPM (Words Per Minute)** - Standard typing speed metric (1 word = 5 characters)
- **Accuracy** - Percentage of correctly typed characters
- **Streak** - Consecutive days with at least one practice session
- **Level** - Your current level (1 level per 3 achievements unlocked)

### Achievements

Unlock achievements by reaching milestones:

- **⚡ Speed**: 20, 30, 40, 50 WPM
- **🎯 Accuracy**: 90%, 95%, 98%
- **🔥 Consistency**: 3, 7, 30 day streaks
- **🌟 Milestones**: First session, 10 sessions, 50 sessions, 1 hour practice time

### Analytics Dashboard

View your progress with:
- **Overview Stats** - Best WPM, accuracy, practice time, streak
- **Progress Charts** - WPM and accuracy trends over time
- **Problem Keys** - Identification of frequently missed keys
- **Recent Sessions** - History of your practice sessions
- **Recommendations** - Personalized suggestions for improvement

### Backup & Export

**Automatic Backups:**
- Database is automatically backed up on startup
- Last 10 backups are kept in `backend/data/backups/`

**Manual Backup:**
- Click "Create Backup" on the home screen
- Creates a timestamped copy of your database

**Export Data:**
- Click "Export My Data" to download your profile data as JSON
- Includes all sessions, achievements, and statistics
- Useful for analysis or keeping records

## 🏗️ Project Structure

```
typing-app/
├── backend/
│   ├── app/
│   │   ├── main.py                 # FastAPI application entry point
│   │   ├── database.py             # Database configuration
│   │   ├── models/                 # SQLAlchemy models
│   │   │   ├── user.py            # Profile model
│   │   │   ├── session.py         # Practice session model
│   │   │   └── achievement.py     # Achievement models
│   │   ├── api/                    # API endpoints
│   │   │   ├── profiles.py        # Profile management
│   │   │   ├── practice.py        # Practice sessions
│   │   │   ├── content.py         # Content delivery
│   │   │   ├── achievements.py    # Achievements
│   │   │   ├── analytics.py       # Analytics data
│   │   │   └── backup.py          # Backup/export
│   │   ├── services/               # Business logic
│   │   │   ├── analytics_engine.py    # Error analysis
│   │   │   ├── drill_generator.py     # Adaptive drills
│   │   │   ├── achievement_manager.py # Achievements
│   │   │   └── content_manager.py     # Content selection
│   │   └── utils/
│   │       └── backup.py          # Backup utilities
│   └── data/
│       ├── typing.db              # SQLite database
│       ├── backups/               # Automatic backups
│       └── content/               # Practice texts
├── frontend/
│   ├── index.html                 # Main entry point
│   ├── css/                       # Stylesheets
│   ├── js/
│   │   ├── app.js                # App initialization
│   │   ├── core/                 # Core modules
│   │   ├── components/           # UI components
│   │   └── views/                # Page views
│   └── assets/                   # Images, sounds
└── run.py                        # Launch script
```

## 🔧 Development

### Tech Stack

**Backend:**
- FastAPI 0.104.0+ - Modern Python web framework
- SQLAlchemy 2.0+ - ORM for database operations
- SQLite 3.43+ - Lightweight local database
- Uvicorn 0.24+ - ASGI server

**Frontend:**
- Vanilla JavaScript (ES6+) - No framework for maximum performance
- Modern CSS (Grid/Flexbox) - Responsive design
- Web APIs - Fetch API for HTTP requests

### Why Vanilla JavaScript?

Typing requires <5ms keystroke latency for a responsive experience. Modern frameworks add 5-10ms overhead due to virtual DOM diffing and re-rendering. Vanilla JavaScript allows surgical DOM updates, ensuring the interface feels instantaneous.

### Database Schema

**profiles** - User profiles with stats and settings
**practice_sessions** - Completed typing sessions with detailed metrics
**achievements** - Achievement definitions
**user_achievements** - Unlocked achievements per profile
**content_items** - Practice texts with metadata
**drill_patterns** - User-specific error patterns

### API Endpoints

**Profiles:**
- `GET /api/profiles` - List all profiles
- `POST /api/profiles` - Create new profile
- `GET /api/profiles/{id}` - Get profile by ID
- `GET /api/profiles/{id}/stats` - Get profile statistics

**Sessions:**
- `POST /api/sessions/start` - Start new session
- `PUT /api/sessions/{id}/update` - Update progress
- `POST /api/sessions/{id}/complete` - Complete session

**Content:**
- `GET /api/content/random` - Get random practice text
- `POST /api/content/generate-drill` - Generate adaptive drill

**Achievements:**
- `GET /api/achievements` - List all achievements
- `GET /api/achievements/unlocked` - Get unlocked achievements
- `POST /api/achievements/check` - Check for new unlocks

**Analytics:**
- `GET /api/analytics/overview` - Dashboard statistics
- `GET /api/analytics/progress` - Progress over time
- `GET /api/analytics/error-patterns` - Problem key analysis
- `GET /api/analytics/recent-sessions` - Session history

**Backup:**
- `POST /api/backup/create` - Create database backup
- `GET /api/backup/list` - List available backups
- `POST /api/backup/export/profile` - Export profile data
- `GET /api/backup/export/profile/{id}/download` - Download export

## 🎯 Performance

The app is optimized for:
- **< 5ms keystroke latency** - Immediate visual feedback
- **< 1s page load** - Fast initial load
- **< 50ms API response** - Quick data retrieval
- **< 100ms session save** - Instant save on completion

## 💾 Data Safety

- **Automatic backups** on every startup
- **WAL mode** for SQLite ensures data integrity
- **Transaction safety** prevents corruption
- **Export functionality** for manual backups
- **Last 10 backups kept** to save disk space

## 🐛 Troubleshooting

### Server won't start
- Ensure Python 3.9.6+ is installed: `python3 --version`
- Check virtual environment is activated: `source venv/bin/activate`
- Verify port 8000 is available: `lsof -i :8000`

### Database errors
- Database is automatically initialized on first run
- If corrupted, restore from backup in `backend/data/backups/`
- Last resort: delete `typing.db` (will lose all data)

### Browser issues
- Hard refresh to clear cache: Cmd+Shift+R (Mac) or Ctrl+Shift+R (Windows)
- Try a different browser (Chrome, Safari, Firefox)
- Check browser console for errors

### Performance issues
- Close other resource-intensive applications
- Check CPU usage - should be <10% during typing
- Restart the server if it's been running for days

## 📝 License

This project is created for personal use. Feel free to modify and adapt to your needs.

## 🤝 Contributing

This is a personal project, but suggestions and improvements are welcome!

## 📧 Support

For issues or questions, create an issue in the project repository.

---

**Happy Typing! ⌨️✨**
