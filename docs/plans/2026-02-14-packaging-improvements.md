# Packaging Improvements Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Automate prerequisite installation and exclude user data from deployment packages for macOS.

**Architecture:** Enhanced bash script in package_app.sh excludes database/backups while preserving content. Enhanced setup.sh auto-installs Homebrew and Python with retry logic, then initializes fresh database.

**Tech Stack:** Bash scripting, Homebrew, Python 3.9+, SQLite

---

## Task 1: Modify package_app.sh for Selective File Inclusion

**Files:**
- Modify: `package_app.sh` (lines 14-20, 233-239)

**Step 1: Add verification function for package contents**

Add after line 9 (after PACKAGE_DIR definition):

```bash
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
```

**Step 2: Replace file copying logic with selective copy**

Replace lines 14-20:

```bash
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
```

**Step 3: Add verification call before archiving**

Replace lines 233-239 (the cleanup section):

```bash
# Exclude unnecessary files
echo "🧹 Cleaning up..."
rm -rf "${PACKAGE_DIR}/backend/__pycache__"
rm -rf "${PACKAGE_DIR}/backend/app/__pycache__"
find "${PACKAGE_DIR}" -type d -name "__pycache__" -exec rm -rf {} + 2>/dev/null || true
find "${PACKAGE_DIR}" -name "*.pyc" -delete 2>/dev/null || true
find "${PACKAGE_DIR}" -name ".DS_Store" -delete 2>/dev/null || true

# Verify package contents
verify_package_contents "${PACKAGE_DIR}"
```

**Step 4: Update final summary message**

Replace lines 264-269 (the final summary):

```bash
echo "💡 The package includes:"
echo "  ✅ Complete application code"
echo "  ✅ Setup scripts with automated prerequisite installation"
echo "  ✅ Practice content (books, quotes, facts, jokes, proverbs, songs, speeches)"
echo "  ✅ Documentation"
echo "  ❌ NO user data (fresh database will be created on target Mac)"
echo ""
```

**Step 5: Test the packaging script**

Run: `./package_app.sh`

Expected output:
```
📦 Packaging Typing Practice App...
📋 Copying files...
✅ Copied practice content (books, quotes, facts, etc.)
✅ File copying complete
🧹 Cleaning up...
🔍 Verifying package contents...
✅ Content files: 7
✅ No database files
✅ No backups directory
✅ Package verification passed
📦 Creating archive...
✅ Created: typing-practice-app-YYYYMMDD.zip
```

**Step 6: Verify package contents manually**

Run:
```bash
LATEST_PACKAGE=$(ls -t typing-practice-app-*.zip | head -1)
unzip -l "$LATEST_PACKAGE" | grep -E "(\.db|backups|content)"
```

Expected:
- Should see `backend/data/content/` files (7 files)
- Should NOT see any `.db` files
- Should NOT see `backups/` directory

**Step 7: Commit changes**

```bash
git add package_app.sh
git commit -m "feat(packaging): exclude user data, include content only

- Add verification function for package contents
- Selectively copy backend files excluding database and backups
- Keep all practice content (books, quotes, facts, etc.)
- Verify no database files in package before archiving

Co-Authored-By: Claude Sonnet 4.5 <noreply@anthropic.com>"
```

---

## Task 2: Create Retry Logic Function for setup.sh

**Files:**
- Modify: `package_app.sh` (inside the setup.sh heredoc, after line 26)

**Step 1: Add retry function to setup.sh**

Add after line 26 (after the "Setting up Typing Practice App" message) inside the SETUPEOF heredoc:

```bash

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
```

**Step 2: No test needed (bash function)**

This is infrastructure code that will be tested when we use it in the next tasks.

**Step 3: Commit changes**

```bash
git add package_app.sh
git commit -m "feat(setup): add retry logic with user prompts

- Add retry_command function with 3 attempts
- Provide retry/skip/manual/quit options
- Add show_manual_steps function with detailed instructions
- Support for Homebrew, Python, pip, and database setup failures

Co-Authored-By: Claude Sonnet 4.5 <noreply@anthropic.com>"
```

---

## Task 3: Add Homebrew Installation to setup.sh

**Files:**
- Modify: `package_app.sh` (inside setup.sh heredoc, after the retry functions)

**Step 1: Add Homebrew installation logic**

Add after the `show_manual_steps` function, before the Python version check:

```bash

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
```

**Step 2: Test Homebrew detection (if already installed)**

Create a test script to verify the logic:

```bash
# Test with Homebrew already installed
bash -c '
if command -v brew &> /dev/null; then
    echo "PASS: Homebrew detected"
    brew --version | head -1
else
    echo "FAIL: Homebrew not detected"
fi
'
```

Expected: `PASS: Homebrew detected` and version number

**Step 3: Commit changes**

```bash
git add package_app.sh
git commit -m "feat(setup): add Homebrew installation with retry

- Check if Homebrew already installed
- Auto-install via official script if missing
- Handle Apple Silicon PATH configuration
- Verify installation succeeded
- Use retry logic for network failures

Co-Authored-By: Claude Sonnet 4.5 <noreply@anthropic.com>"
```

---

## Task 4: Add Python Installation to setup.sh

**Files:**
- Modify: `package_app.sh` (inside setup.sh heredoc, replace Python version check)

**Step 1: Replace Python version check with installation logic**

Replace lines 29-38 (the existing Python version check):

```bash
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "🐍 Checking Python..."
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

REQUIRED_VERSION="3.9"
PYTHON_CMD=""

# Check for python3 command
if command -v python3 &> /dev/null; then
    PYTHON_VERSION=$(python3 --version 2>&1 | grep -oE '[0-9]+\.[0-9]+' | head -1)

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
        PYTHON_VERSION=$(python3 --version 2>&1 | grep -oE '[0-9]+\.[0-9]+' | head -1)
        echo "✅ Python $PYTHON_VERSION installed successfully"
        PYTHON_CMD="python3"
    else
        echo "❌ Python installation failed"
        show_manual_steps "Install Python"
        exit 1
    fi
fi

echo ""
```

**Step 2: Test Python detection**

Test with Python already installed:

```bash
python3 --version
```

Expected: `Python 3.x.x` where x >= 9

**Step 3: Commit changes**

```bash
git add package_app.sh
git commit -m "feat(setup): add Python installation with version check

- Check for Python 3.9+ availability
- Auto-install Python 3.11 via Homebrew if needed
- Handle older Python versions
- Verify installation succeeded
- Use retry logic for failures

Co-Authored-By: Claude Sonnet 4.5 <noreply@anthropic.com>"
```

---

## Task 5: Add Database Initialization to setup.sh

**Files:**
- Modify: `package_app.sh` (inside setup.sh heredoc, before completion message)

**Step 1: Add database initialization after pip install**

Add after line 50 (after pip install), before the completion message:

```bash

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
```

**Step 2: Update completion message**

Replace lines 52-57 (the completion message):

```bash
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
```

**Step 3: Test database initialization logic**

Run (if venv exists):
```bash
source venv/bin/activate
python initialize_achievements.py
ls -la backend/data/typing.db
```

Expected: Database file created with 14 achievements

**Step 4: Commit changes**

```bash
git add package_app.sh
git commit -m "feat(setup): add automatic database initialization

- Run initialize_achievements.py after dependencies installed
- Verify database file created
- Count achievements (should be 14)
- Update completion message with installed components summary

Co-Authored-By: Claude Sonnet 4.5 <noreply@anthropic.com>"
```

---

## Task 6: Update DEPLOYMENT.md

**Files:**
- Modify: `package_app.sh` (inside DEPLOYMENT.md heredoc, lines 143-227)

**Step 1: Replace DEPLOYMENT.md content with updated instructions**

Replace the entire READMEEOF heredoc (lines 143-227):

```bash
# Create README for deployment
cat > "${PACKAGE_DIR}/DEPLOYMENT.md" << 'READMEEOF'
# Typing Practice App - Deployment Guide

## Quick Start (Automated Setup)

### macOS:
```bash
# 1. Extract the package
unzip typing-practice-app-YYYYMMDD.zip
cd typing-practice-app-YYYYMMDD

# 2. Run automated setup (one time only)
chmod +x setup.sh start.sh
./setup.sh

# The setup script will automatically:
#   - Install Homebrew (if not present)
#   - Install Python 3.9+ (if not present)
#   - Create virtual environment
#   - Install all Python dependencies
#   - Initialize fresh database with achievements

# 3. Start the app
./start.sh

# 4. Open browser to http://127.0.0.1:8000
```

## What Gets Installed

The automated setup script will check for and install:

- **Homebrew** - Package manager for macOS (if not already installed)
- **Python 3.9+** - Programming language runtime (installs Python 3.11 if needed)
- **Virtual Environment** - Isolated Python environment in `venv/`
- **Python Packages**:
  - fastapi - Web framework
  - uvicorn - ASGI server
  - sqlalchemy - Database toolkit
  - pydantic - Data validation
  - python-dateutil - Date utilities
- **Fresh Database** - typing.db with 14 achievements

## Requirements

- **macOS 10.13 or higher**
- **Internet connection** - Only needed during initial setup to download packages
- **~200MB disk space** - For Python, packages, and app
- **Admin password** - May be required for Homebrew installation

## Troubleshooting

### Setup Failures

The setup script includes automatic retry logic. If a step fails:
- **[r] Retry** - Try the step again (useful for temporary network issues)
- **[s] Skip** - Skip this step and continue (not recommended)
- **[m] Manual** - Show manual installation instructions
- **[q] Quit** - Exit setup

### Common Issues

**"Command not found: brew" after Homebrew installation**
- Close Terminal and open a new window
- Or run: `eval "$(/opt/homebrew/bin/brew shellenv)"` (Apple Silicon)
- Or run: `eval "$(/usr/local/bin/brew shellenv)"` (Intel Mac)

**"Python version too old"**
- The setup script will automatically install Python 3.11
- If manual installation needed: `brew install python@3.11`

**"pip install failed"**
- Check internet connection
- Retry the setup script - it will skip already-completed steps
- Manual install: `source venv/bin/activate && pip install -r backend/requirements.txt`

**"Port 8000 already in use"**
- Close any other apps using port 8000
- Or edit `run.py` to use a different port

**"Permission denied" errors**
- Run: `chmod +x setup.sh start.sh`
- You may need to enter your admin password during Homebrew installation

### Starting Fresh

If you want to completely reset:
```bash
# Remove virtual environment and database
rm -rf venv/
rm -f backend/data/typing.db

# Run setup again
./setup.sh
```

## Data Management

### Fresh Installation
This package includes:
- ✅ All practice content (books, quotes, facts, jokes, proverbs, songs, speeches)
- ✅ Application code and configuration
- ❌ NO user profiles or progress data

The setup script creates a fresh database automatically.

### Transferring User Data

If you want to transfer your existing profiles from another computer:

1. On the **old computer**, copy your database:
   ```bash
   cp backend/data/typing.db ~/Desktop/typing-backup.db
   ```

2. Transfer `typing-backup.db` to the **new computer**

3. On the **new computer**, after running setup:
   ```bash
   cp ~/Desktop/typing-backup.db backend/data/typing.db
   ```

## Features

- ⌨️ **Multiple profiles** with independent progress tracking
- 🎯 **Adaptive drill mode** targeting your problem keys
- 📊 **Detailed analytics** and progress visualization
- 🏆 **Achievement system** with 14 unlockable achievements
- 💾 **Automatic backups** of your progress
- 🚀 **<5ms keystroke latency** for accurate WPM measurement
- 📴 **Works completely offline** after initial setup
- 🎨 **Diverse content** - books, quotes, facts, jokes, proverbs, songs, speeches

## Manual Profile Management

```bash
# List all profiles
./venv/bin/python manage_profiles.py list

# Create a new profile
./venv/bin/python manage_profiles.py create "Profile Name"

# Delete a profile
./venv/bin/python manage_profiles.py delete <profile_id>
```

## Uninstalling

To completely remove the app:
```bash
# From the app directory
rm -rf venv/
rm -rf backend/data/

# If you want to remove Homebrew and Python (affects other apps!)
# brew uninstall python@3.11
# /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/uninstall.sh)"
```

## Support

For issues or questions:
1. Check this DEPLOYMENT.md file
2. See README.md for detailed feature documentation
3. Check the error messages - they include helpful troubleshooting steps

---

**Happy Typing! ⌨️✨**
READMEEOF
```

**Step 2: Verify DEPLOYMENT.md is created correctly**

Run:
```bash
./package_app.sh
LATEST_PACKAGE=$(ls -t typing-practice-app-*.zip | head -1)
unzip -p "$LATEST_PACKAGE" "*/DEPLOYMENT.md" | head -20
```

Expected: Should see the new DEPLOYMENT.md header with "Automated Setup"

**Step 3: Commit changes**

```bash
git add package_app.sh
git commit -m "docs(deployment): update guide for automated setup

- Document automated Homebrew and Python installation
- Explain what gets installed and why
- Add troubleshooting for common setup issues
- Clarify data management (fresh install vs transfer)
- Include retry logic usage instructions

Co-Authored-By: Claude Sonnet 4.5 <noreply@anthropic.com>"
```

---

## Task 7: End-to-End Testing

**Files:**
- No files to modify (testing only)

**Step 1: Create a clean package**

Run:
```bash
./package_app.sh
```

Expected output should include:
```
✅ Content files: 7
✅ No database files
✅ No backups directory
✅ Package verification passed
```

**Step 2: Extract package to test directory**

Run:
```bash
LATEST_PACKAGE=$(ls -t typing-practice-app-*.zip | head -1)
mkdir -p /tmp/typing-test
cd /tmp/typing-test
unzip ~/path/to/typing-app/"$LATEST_PACKAGE"
cd typing-practice-app-*
```

**Step 3: Test setup script with existing Homebrew/Python**

Run:
```bash
./setup.sh
```

Expected:
- Should detect existing Homebrew and Python
- Should create venv
- Should install dependencies
- Should create database with 14 achievements
- Should show completion message

**Step 4: Verify installation**

Run:
```bash
# Check venv exists
ls -la venv/bin/python

# Check packages installed
./venv/bin/pip list | grep -E "(fastapi|uvicorn|sqlalchemy)"

# Check database
ls -la backend/data/typing.db
./venv/bin/python -c "
import sqlite3
conn = sqlite3.connect('backend/data/typing.db')
cursor = conn.cursor()
cursor.execute('SELECT COUNT(*) FROM achievements')
print(f'Achievements: {cursor.fetchone()[0]}')
conn.close()
"

# Check content files
ls backend/data/content/
```

Expected:
- venv exists with Python
- All required packages installed
- Database exists with 14 achievements
- 7 content files present

**Step 5: Test app startup**

Run:
```bash
./start.sh &
sleep 3
curl -s http://127.0.0.1:8000/health
pkill -f "python run.py"
```

Expected: Should return health check response

**Step 6: Verify no user data in package**

Run:
```bash
# Should find NO database files
find . -name "*.db*"

# Should find NO backups directory
find . -type d -name "backups"

# Should find content directory
find . -type d -name "content"
```

Expected:
- No .db files found in package
- No backups directory
- Content directory exists

**Step 7: Clean up test directory**

Run:
```bash
cd ~/path/to/typing-app
rm -rf /tmp/typing-test
```

**Step 8: Document testing completion**

Create test summary:
```bash
cat > TEST_RESULTS.md << 'EOF'
# Packaging Improvements - Test Results

**Date:** $(date +%Y-%m-%d)

## Test Summary

### ✅ Package Creation
- [x] Creates package without database files
- [x] Includes all 7 content files
- [x] Excludes backups directory
- [x] Verification checks pass

### ✅ Setup Script
- [x] Detects existing Homebrew
- [x] Detects existing Python 3.9+
- [x] Creates virtual environment
- [x] Installs dependencies successfully
- [x] Initializes database with 14 achievements

### ✅ App Functionality
- [x] App starts successfully
- [x] Health check responds
- [x] Database accessible
- [x] Content files loaded

### ✅ Data Exclusion
- [x] No .db files in package
- [x] No backups directory in package
- [x] Fresh database created on setup

## Conclusion

All tests passed. Package ready for deployment.
EOF
```

**Step 9: Commit test results**

```bash
git add TEST_RESULTS.md
git commit -m "test: verify packaging improvements implementation

- Package excludes user data correctly
- Setup script handles prerequisites
- Database initializes with achievements
- App starts and runs successfully
- All acceptance criteria met

Co-Authored-By: Claude Sonnet 4.5 <noreply@anthropic.com>"
```

---

## Task 8: Create Release Package

**Files:**
- No files to modify (release process)

**Step 1: Final package creation**

Run:
```bash
./package_app.sh
```

**Step 2: Document package details**

Run:
```bash
LATEST_PACKAGE=$(ls -t typing-practice-app-*.zip | head -1)
echo "📦 Release Package: $LATEST_PACKAGE"
echo "📊 Package Size: $(du -h "$LATEST_PACKAGE" | cut -f1)"
echo "📁 Package Contents:"
unzip -l "$LATEST_PACKAGE" | tail -1
```

**Step 3: Create release notes**

```bash
cat > RELEASE_NOTES.md << 'EOF'
# Typing Practice App - Release Notes

## Version: $(date +%Y.%m.%d)

### New Features

#### 🚀 Automated Setup for macOS
- One-command installation: just run `./setup.sh`
- Automatically installs Homebrew if not present
- Automatically installs Python 3.9+ if not present
- Creates virtual environment and installs all dependencies
- Initializes fresh database with 14 achievements

#### 🔒 Clean Package Distribution
- No user data included in packages
- Fresh database created on each installation
- All practice content included (7 content types)
- Reduced package size by excluding databases and backups

#### 🔄 Intelligent Error Handling
- Retry failed installation steps automatically
- User-friendly prompts for network failures
- Detailed manual instructions for each step
- Skip/retry/manual options for flexibility

### Installation

1. Download and extract `typing-practice-app-YYYYMMDD.zip`
2. Run `./setup.sh`
3. Run `./start.sh`
4. Open browser to http://127.0.0.1:8000

### Requirements

- macOS 10.13 or higher
- Internet connection (for initial setup only)
- ~200MB disk space

### What's Included

- Complete typing practice application
- 7 content types: books, quotes, facts, jokes, proverbs, songs, speeches
- Achievement system with 14 achievements
- Profile management and progress tracking
- Adaptive drill mode
- Analytics and statistics

### Documentation

- `DEPLOYMENT.md` - Complete setup and troubleshooting guide
- `README.md` - Feature documentation and usage guide
EOF
```

**Step 4: Final commit**

```bash
git add RELEASE_NOTES.md
git commit -m "docs: add release notes for automated packaging

Release includes automated setup, clean packages, and error handling.

Co-Authored-By: Claude Sonnet 4.5 <noreply@anthropic.com>"
```

**Step 5: Tag release**

```bash
git tag -a v$(date +%Y.%m.%d) -m "Release: Automated packaging improvements

- Automated Homebrew and Python installation
- Clean packages without user data
- Intelligent retry logic and error handling
- Fresh database initialization
"
```

---

## Success Criteria Checklist

After completing all tasks, verify:

- [ ] Package excludes typing.db* files
- [ ] Package excludes backend/data/backups/
- [ ] Package includes backend/data/content/ (7 files)
- [ ] Setup script detects and installs Homebrew if missing
- [ ] Setup script detects and installs Python 3.9+ if missing
- [ ] Setup script creates virtual environment
- [ ] Setup script installs all dependencies
- [ ] Setup script initializes database with 14 achievements
- [ ] Retry logic works for failed installations
- [ ] Manual instructions provided for each failure type
- [ ] App starts successfully after setup
- [ ] DEPLOYMENT.md documents automated setup
- [ ] All tests pass
- [ ] Package verification checks pass

## Estimated Time

- Task 1: 10 minutes (selective file copying)
- Task 2: 15 minutes (retry logic function)
- Task 3: 10 minutes (Homebrew installation)
- Task 4: 10 minutes (Python installation)
- Task 5: 15 minutes (database initialization)
- Task 6: 10 minutes (DEPLOYMENT.md update)
- Task 7: 20 minutes (end-to-end testing)
- Task 8: 10 minutes (release package)

**Total: ~100 minutes (1.5-2 hours)**

## Notes

- All bash code is in `package_app.sh` - the script generates setup.sh dynamically
- Test each task incrementally by running `./package_app.sh` and extracting the package
- The setup.sh script is created inside a heredoc, so escaping is important
- Use `retry_command` wrapper for any operation that might fail due to network/environment
- Each commit follows conventional commits format with co-author attribution
