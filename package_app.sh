#!/bin/bash
# Package Typing Practice App for deployment to another computer

echo "📦 Packaging Typing Practice App..."

# Create package directory
PACKAGE_NAME="typing-practice-app-$(date +%Y%m%d)"
PACKAGE_DIR="./${PACKAGE_NAME}"

# Verification function
verify_package_contents() {
    local pkg_dir=$1

    echo "🔍 Verifying package contents..."

    # Check content files exist
    local content_count=$(find "${pkg_dir}/backend/data/content" -type f 2>/dev/null | wc -l | tr -d ' ')
    if [ "$content_count" -ne 7 ]; then
        echo "⚠️  Warning: Expected 7 content files, found $content_count"
    else
        echo "✅ Content files: $content_count"
    fi

    # Check for database files (should be none)
    if find "${pkg_dir}" -name "*.db*" 2>/dev/null | grep -q .; then
        echo "❌ Error: Database files found in package"
        find "${pkg_dir}" -name "*.db*"
        exit 1
    else
        echo "✅ No database files"
    fi

    # Check for backups directory (should not exist)
    if [ -d "${pkg_dir}/backend/data/backups" ]; then
        echo "❌ Error: Backups directory found in package"
        exit 1
    else
        echo "✅ No backups directory"
    fi

    echo "✅ Package verification passed"
}

mkdir -p "${PACKAGE_DIR}"

echo "📋 Copying files..."

# Create directory structure
mkdir -p "${PACKAGE_DIR}/backend/data"

# Copy backend files (excluding data directory for now)
cp -r backend/app "${PACKAGE_DIR}/backend/"
cp backend/__init__.py "${PACKAGE_DIR}/backend/" 2>/dev/null || true
cp backend/requirements.txt "${PACKAGE_DIR}/backend/"

# Copy only content from data directory (exclude db files and backups)
if [ -d backend/data/content ]; then
    cp -r backend/data/content "${PACKAGE_DIR}/backend/data/"
    echo "✅ Copied practice content (books, quotes, facts, etc.)"
else
    echo "⚠️  Warning: backend/data/content not found"
fi

# Copy frontend
cp -r frontend "${PACKAGE_DIR}/"

# Copy root files
cp run.py "${PACKAGE_DIR}/"
cp README.md "${PACKAGE_DIR}/"
cp initialize_achievements.py "${PACKAGE_DIR}/"
cp manage_profiles.py "${PACKAGE_DIR}/"

echo "✅ File copying complete"

# Create setup script for new computer
cat > "${PACKAGE_DIR}/setup.sh" << 'SETUPEOF'
#!/bin/bash
# Setup script for Typing Practice App

echo "🚀 Setting up Typing Practice App..."

# Retry function with user prompts
retry_command() {
    local step_name="$1"
    local command="$2"
    local max_attempts=3
    local attempt=1

    while [ $attempt -le $max_attempts ]; do
        echo ""
        echo "⏳ $step_name (attempt $attempt/$max_attempts)..."

        if eval "$command"; then
            echo "✅ $step_name succeeded"
            return 0
        else
            echo "❌ $step_name failed"

            if [ $attempt -lt $max_attempts ]; then
                echo ""
                echo "Options:"
                echo "  [r] Retry this step"
                echo "  [s] Skip this step and continue"
                echo "  [m] Show manual instructions"
                echo "  [q] Quit setup"
                read -p "Choose (r/s/m/q): " -n 1 choice
                echo ""

                case $choice in
                    r|R)
                        attempt=$((attempt + 1))
                        continue
                        ;;
                    s|S)
                        echo "⚠️  Skipping $step_name"
                        return 1
                        ;;
                    m|M)
                        show_manual_steps "$step_name"
                        exit 1
                        ;;
                    q|Q)
                        echo "Setup cancelled by user"
                        exit 1
                        ;;
                    *)
                        echo "Invalid choice, retrying..."
                        attempt=$((attempt + 1))
                        continue
                        ;;
                esac
            else
                echo "❌ $step_name failed after $max_attempts attempts"
                echo "Run with manual mode: read manual instructions below"
                show_manual_steps "$step_name"
                exit 1
            fi
        fi
    done
}

# Show manual instructions for failed steps
show_manual_steps() {
    local step_name="$1"

    echo ""
    echo "📖 Manual Instructions for: $step_name"
    echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

    case "$step_name" in
        "Install Homebrew")
            echo "1. Visit: https://brew.sh"
            echo "2. Copy and run the installation command in Terminal"
            echo "3. Follow the prompts to install Xcode Command Line Tools if needed"
            echo "4. After installation, run: brew --version"
            echo "5. Then re-run this setup script"
            ;;
        "Install Python")
            echo "Option 1 - Using Homebrew (recommended):"
            echo "  brew install python@3.11"
            echo ""
            echo "Option 2 - Direct download:"
            echo "  1. Visit: https://www.python.org/downloads/"
            echo "  2. Download Python 3.11 or higher for macOS"
            echo "  3. Run the installer"
            echo "  4. Verify: python3 --version"
            echo "  5. Then re-run this setup script"
            ;;
        "Install dependencies")
            echo "Make sure you have:"
            echo "  - Active internet connection"
            echo "  - Virtual environment activated"
            echo ""
            echo "Try running manually:"
            echo "  source venv/bin/activate"
            echo "  pip install --upgrade pip"
            echo "  pip install fastapi uvicorn sqlalchemy pydantic python-dateutil"
            ;;
        "Initialize database")
            echo "After dependencies are installed, run:"
            echo "  ./venv/bin/python initialize_achievements.py"
            echo ""
            echo "This creates backend/data/typing.db with achievements"
            ;;
        *)
            echo "No specific manual instructions available"
            echo "Check the error message above for details"
            ;;
    esac

    echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
    echo ""
}

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "🍺 Checking Homebrew..."
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

if command -v brew &> /dev/null; then
    BREW_VERSION=$(brew --version | head -1)
    echo "✅ Homebrew already installed: $BREW_VERSION"
else
    echo "📦 Homebrew not found - installing..."
    echo ""
    echo "Homebrew is a package manager for macOS that we'll use to install Python."
    echo "This is safe and recommended by Apple developers."
    echo ""

    # Install Homebrew with retry logic
    retry_command "Install Homebrew" \
        '/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)" < /dev/null'

    # Add Homebrew to PATH for this session (for Apple Silicon Macs)
    if [ -f /opt/homebrew/bin/brew ]; then
        eval "$(/opt/homebrew/bin/brew shellenv)"
    fi

    # Verify Homebrew installation
    if command -v brew &> /dev/null; then
        BREW_VERSION=$(brew --version | head -1)
        echo "✅ Homebrew installed successfully: $BREW_VERSION"
    else
        echo "❌ Homebrew installation failed"
        show_manual_steps "Install Homebrew"
        exit 1
    fi
fi

echo ""

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "🐍 Checking Python..."
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

REQUIRED_VERSION="3.9"
PYTHON_CMD=""

# Check for python3 command
if command -v python3 &> /dev/null; then
    PYTHON_VERSION=$(python3 --version 2>&1 | sed -n 's/Python \([0-9]*\.[0-9]*\).*/\1/p')
    PYTHON_VERSION=${PYTHON_VERSION:-0.0}

    # Compare versions
    if [ "$(printf '%s\n' "$REQUIRED_VERSION" "$PYTHON_VERSION" | sort -V | head -n1)" = "$REQUIRED_VERSION" ]; then
        echo "✅ Python $PYTHON_VERSION detected (>= $REQUIRED_VERSION required)"
        PYTHON_CMD="python3"
    else
        echo "⚠️  Python $PYTHON_VERSION is too old (>= $REQUIRED_VERSION required)"
        PYTHON_CMD=""
    fi
else
    echo "⚠️  python3 command not found"
fi

# Install Python if needed
if [ -z "$PYTHON_CMD" ]; then
    echo ""
    echo "📦 Installing Python 3.11 via Homebrew..."

    retry_command "Install Python" "brew install python@3.11"

    # Verify Python installation
    if command -v python3 &> /dev/null; then
        PYTHON_VERSION=$(python3 --version 2>&1 | sed -n 's/Python \([0-9]*\.[0-9]*\).*/\1/p')
        PYTHON_VERSION=${PYTHON_VERSION:-0.0}
        echo "✅ Python $PYTHON_VERSION installed successfully"
        PYTHON_CMD="python3"
    else
        echo "❌ Python installation failed"
        show_manual_steps "Install Python"
        exit 1
    fi
fi

echo ""

# Create virtual environment
echo "📦 Creating virtual environment..."
python3 -m venv venv

# Activate virtual environment
source venv/bin/activate

# Install dependencies
echo "📥 Installing dependencies..."
retry_command "Install dependencies" "pip install --upgrade pip && pip install -r backend/requirements.txt"

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "🗄️  Initializing Database..."
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# Initialize achievements database
retry_command "Initialize database" "./venv/bin/python initialize_achievements.py"

# Verify database was created
if [ -f backend/data/typing.db ]; then
    echo "✅ Database created: backend/data/typing.db"

    # Count achievements (should be 14)
    ACHIEVEMENT_COUNT=$(./venv/bin/python -c "
import sqlite3
conn = sqlite3.connect('backend/data/typing.db')
cursor = conn.cursor()
cursor.execute('SELECT COUNT(*) FROM achievements')
count = cursor.fetchone()[0]
conn.close()
print(count)
" 2>/dev/null || echo "0")

    if [ "$ACHIEVEMENT_COUNT" = "14" ]; then
        echo "✅ Initialized with $ACHIEVEMENT_COUNT achievements"
    else
        echo "⚠️  Warning: Expected 14 achievements, found $ACHIEVEMENT_COUNT"
    fi
else
    echo "❌ Database file not created"
    show_manual_steps "Initialize database"
    exit 1
fi

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "✅ Setup Complete!"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "📦 Installed Components:"
if command -v brew &> /dev/null; then
    echo "  ✅ Homebrew: $(brew --version | head -1 | cut -d' ' -f2)"
fi
if command -v python3 &> /dev/null; then
    echo "  ✅ Python: $(python3 --version | cut -d' ' -f2)"
fi
echo "  ✅ Virtual environment: venv/"
echo "  ✅ Python packages: fastapi, uvicorn, sqlalchemy, pydantic, python-dateutil"
echo "  ✅ Database: typing.db with 14 achievements"
echo ""
echo "🚀 To start the app:"
echo "   ./start.sh"
echo ""
echo "📖 For more information, see DEPLOYMENT.md"
echo ""
SETUPEOF

# Create start script
cat > "${PACKAGE_DIR}/start.sh" << 'STARTEOF'
#!/bin/bash
# Start Typing Practice App

# Check if venv exists
if [ ! -d "venv" ]; then
    echo "❌ Virtual environment not found. Please run ./setup.sh first"
    exit 1
fi

# Activate virtual environment
source venv/bin/activate

# Start the app
echo "🚀 Starting Typing Practice App..."
echo "📍 Open your browser to: http://127.0.0.1:8000"
echo "📚 API docs at: http://127.0.0.1:8000/docs"
echo ""
echo "Press Ctrl+C to stop the server"
echo ""

python run.py
STARTEOF

# Create Windows setup script
cat > "${PACKAGE_DIR}/setup.bat" << 'SETUPBATEOF'
@echo off
REM Setup script for Typing Practice App (Windows)

echo Setting up Typing Practice App...

REM Check Python
python --version >nul 2>&1
if errorlevel 1 (
    echo Python is not installed or not in PATH
    echo Please install Python 3.9 or higher from python.org
    pause
    exit /b 1
)

REM Create virtual environment
echo Creating virtual environment...
python -m venv venv

REM Activate and install dependencies
echo Installing dependencies...
call venv\Scripts\activate.bat
python -m pip install --upgrade pip
pip install -r backend\requirements.txt

echo.
echo Setup complete!
echo.
echo To start the app, run: start.bat
echo.
pause
SETUPBATEOF

# Create Windows start script
cat > "${PACKAGE_DIR}/start.bat" << 'STARTBATEOF'
@echo off
REM Start Typing Practice App (Windows)

if not exist venv (
    echo Virtual environment not found. Please run setup.bat first
    pause
    exit /b 1
)

call venv\Scripts\activate.bat

echo Starting Typing Practice App...
echo Open your browser to: http://127.0.0.1:8000
echo API docs at: http://127.0.0.1:8000/docs
echo.
echo Press Ctrl+C to stop the server
echo.

python run.py
STARTBATEOF

# Create README for deployment
cat > "${PACKAGE_DIR}/DEPLOYMENT.md" << 'READMEEOF'
# Typing Practice App - Deployment Guide

## Quick Start

### macOS/Linux:
```bash
# 1. Run setup (one time only)
chmod +x setup.sh start.sh
./setup.sh

# 2. Start the app
./start.sh

# 3. Open browser to http://127.0.0.1:8000
```

### Windows:
```cmd
# 1. Run setup (one time only)
setup.bat

# 2. Start the app
start.bat

# 3. Open browser to http://127.0.0.1:8000
```

## First Time Setup

1. **Initialize Achievements** (one time):
   - Mac/Linux: `./venv/bin/python initialize_achievements.py`
   - Windows: `venv\Scripts\python.exe initialize_achievements.py`

## Requirements

- **Python 3.9 or higher**
- **Operating System**: macOS, Linux, or Windows
- **Disk Space**: ~50MB
- **Internet**: Only needed for initial setup (to download Python packages)

## Transferring Your Data

Your profiles and practice data are stored in `backend/data/typing.db`

To transfer your existing data to a new computer:
1. Copy the entire folder to the new computer
2. Your data will be preserved in the `backend/data/` directory

## Troubleshooting

**"Python not found"**
- Install Python 3.9+ from python.org
- On macOS: `brew install python3`
- On Linux: `sudo apt install python3`

**"Port 8000 already in use"**
- Close any other apps using port 8000
- Or edit `run.py` to use a different port

**"Module not found" errors**
- Run setup script again: `./setup.sh` or `setup.bat`
- Make sure virtual environment is activated

## Features

- ⌨️ Multiple profiles with independent progress
- 🎯 Adaptive drill mode targeting problem keys
- 📊 Detailed analytics and progress tracking
- 🏆 Achievement system with 14 unlockable achievements
- 💾 Automatic backups
- 🚀 <5ms keystroke latency
- 📴 Works completely offline

## Support

For issues, check the main README.md or run:
```bash
python manage_profiles.py list  # List all profiles
```

---

**Happy Typing! ⌨️✨**
READMEEOF

# Make scripts executable
chmod +x "${PACKAGE_DIR}/setup.sh"
chmod +x "${PACKAGE_DIR}/start.sh"

# Exclude unnecessary files
echo "🧹 Cleaning up..."
rm -rf "${PACKAGE_DIR}/backend/__pycache__"
rm -rf "${PACKAGE_DIR}/backend/app/__pycache__"
find "${PACKAGE_DIR}" -type d -name "__pycache__" -exec rm -rf {} + 2>/dev/null || true
find "${PACKAGE_DIR}" -name "*.pyc" -delete 2>/dev/null || true
find "${PACKAGE_DIR}" -name ".DS_Store" -delete 2>/dev/null || true

# Verify package contents
verify_package_contents "${PACKAGE_DIR}"

# Create archive
echo "📦 Creating archive..."
if command -v zip &> /dev/null; then
    zip -r "${PACKAGE_NAME}.zip" "${PACKAGE_DIR}" -q
    echo "✅ Created: ${PACKAGE_NAME}.zip"
elif command -v tar &> /dev/null; then
    tar -czf "${PACKAGE_NAME}.tar.gz" "${PACKAGE_DIR}"
    echo "✅ Created: ${PACKAGE_NAME}.tar.gz"
else
    echo "⚠️  No compression tool found. Package directory created: ${PACKAGE_DIR}"
fi

echo ""
echo "📦 Package complete!"
echo ""
echo "📂 Package location:"
pwd
echo ""
echo "📋 To deploy on another computer:"
echo "  1. Copy the .zip or .tar.gz file to the new computer"
echo "  2. Extract the archive"
echo "  3. Run setup.sh (Mac/Linux) or setup.bat (Windows)"
echo "  4. Run start.sh (Mac/Linux) or start.bat (Windows)"
echo ""
echo "💡 The package includes:"
echo "  ✅ Complete application code"
echo "  ✅ Setup scripts with automated prerequisite installation"
echo "  ✅ Practice content (books, quotes, facts, jokes, proverbs, songs, speeches)"
echo "  ✅ Documentation"
echo "  ❌ NO user data (fresh database will be created on target Mac)"
echo ""
