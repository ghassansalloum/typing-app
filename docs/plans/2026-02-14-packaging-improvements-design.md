# Packaging Improvements Design

**Date:** 2026-02-14
**Status:** Approved
**Target Platform:** macOS only

## Overview

Enhance the typing app packaging system to provide automated prerequisite installation on target computers and exclude user data from packages. The solution creates a self-contained deployment package that can be copied to any Mac and automatically set up with all dependencies.

## Requirements

### Functional Requirements
1. **Automated Installation**: Auto-install Homebrew and Python 3.9+ if not present on target Mac
2. **Data Exclusion**: Package should exclude user profiles and achievements data
3. **Content Inclusion**: Package should include all practice content (books, quotes, facts, etc.)
4. **Error Recovery**: Retry failed installation steps with user prompts
5. **Database Initialization**: Automatically create fresh database with achievements on first setup

### Non-Functional Requirements
- Target platform: macOS 10.13+ only
- Simple user experience: single setup script
- Clear progress indicators and error messages
- Preserve partial installation progress (don't restart from scratch on retry)

## Architecture

### Components

1. **package_app.sh** - Creates deployment package with selective file inclusion
2. **setup.sh** - Enhanced setup script with automated prerequisite installation
3. **start.sh** - App launcher (unchanged)
4. **DEPLOYMENT.md** - User documentation (updated)

### Design Decision: Enhanced Bash Script Approach

**Chosen Approach:** Single enhanced bash script for setup

**Rationale:**
- Bash is guaranteed available on every Mac
- Simple mental model: one script does everything
- Installation logic is straightforward enough for bash
- Users can easily audit the script before running
- No bootstrapping complexity (vs Python-based installer)

**Alternatives Considered:**
- Python-based installer: Better structure but chicken-egg problem requiring Python to install Python
- Hybrid bash+Python: Unnecessary complexity for this use case

## Detailed Design

### 1. Packaging Changes

**File Exclusion Strategy:**

Excluded from package:
- `backend/data/typing.db*` (all SQLite database files)
- `backend/data/backups/` (backup folder)
- `.DS_Store` files

Included in package:
- `backend/data/content/` (all practice content)
- Empty `backend/data/` directory structure
- All application code and configuration

**Implementation:**
```bash
# Instead of: cp -r backend/ package/
# Do:
mkdir -p package/backend/data
cp -r backend/data/content/ package/backend/data/
cp -r backend/{app,__init__.py,requirements.txt} package/backend/
```

**Verification:**
- Count content files (should be 7)
- Verify no .db files in package
- Display package size and file count

### 2. Setup Script Enhancement

**Installation Flow:**

```
1. Welcome & System Check
   ↓
2. Homebrew Installation (if needed)
   - Check: which brew
   - Install: Official Homebrew script
   - Verify: brew --version
   ↓
3. Python Installation (if needed)
   - Check: python3 --version >= 3.9
   - Install: brew install python@3.11
   - Verify: python3 --version
   ↓
4. Virtual Environment Setup
   - Create: python3 -m venv venv
   - Activate: source venv/bin/activate
   - Upgrade: pip install --upgrade pip
   ↓
5. Dependencies Installation
   - Install: pip install -r backend/requirements.txt
   - Verify: pip list
   ↓
6. Database Initialization
   - Run: ./venv/bin/python initialize_achievements.py
   - Verify: backend/data/typing.db exists
   ↓
7. Success Summary
   - Display installed components
   - Show next steps
```

### 3. Error Handling & Retry Logic

**Retry Function Pattern:**
```bash
retry_command() {
    local step_name=$1
    local command=$2
    local max_attempts=3

    for attempt in 1..$max_attempts; do
        if eval "$command"; then
            return 0
        else
            if [ $attempt -lt $max_attempts ]; then
                echo "❌ $step_name failed (attempt $attempt/$max_attempts)"
                read -p "Retry? (y/n/manual): " choice
                case $choice in
                    y|Y) continue ;;
                    n|N) exit 1 ;;
                    m|manual) show_manual_steps "$step_name"; exit 1 ;;
                esac
            else
                echo "❌ $step_name failed after $max_attempts attempts"
                exit 1
            fi
        fi
    done
}
```

**Error Scenarios:**

| Failure Point | Retry Action | Manual Fallback |
|--------------|--------------|-----------------|
| Homebrew install | Re-run install script | Show brew.sh URL and manual steps |
| Python install | `brew install python@3.11` | Link to python.org download |
| Pip install | Re-run requirements.txt install | Show individual package commands |
| DB initialization | Re-run initialize_achievements.py | Show manual command |

**User Experience:**
- Clear progress: "⏳ Installing Homebrew..."
- Success markers: "✅ Python 3.11 installed"
- Descriptive errors: Not just "command failed"
- User control: Always offer retry/manual/exit options
- Preserve progress: Don't restart from beginning

### 4. Testing Strategy

**Test Scenarios:**

1. **Clean Mac** - No Homebrew, no Python
2. **Homebrew installed** - Only Python missing
3. **Python installed** - Wrong version (e.g., 3.8)
4. **Everything installed** - Should detect and skip installation
5. **Network failure** - Disconnect during Homebrew/pip install
6. **Permission issues** - Test with restricted permissions

**Verification Checklist:**

After setup completes:
- [ ] `venv/` directory exists
- [ ] `venv/bin/python --version` shows 3.9+
- [ ] `pip list` shows all required packages
- [ ] `backend/data/typing.db` exists
- [ ] `sqlite3 backend/data/typing.db "SELECT COUNT(*) FROM achievements"` returns 14
- [ ] `backend/data/content/` has 7 files
- [ ] No `backend/data/backups/` directory
- [ ] `./start.sh` launches app successfully
- [ ] Can create profile and start typing practice

**Package Integrity:**

The `package_app.sh` script will verify:
```bash
# Count content files
content_count=$(find package/backend/data/content -type f | wc -l)
if [ $content_count -ne 7 ]; then
    echo "⚠️  Warning: Expected 7 content files, found $content_count"
fi

# Check for database files (should be none)
if find package -name "*.db*" | grep -q .; then
    echo "❌ Error: Database files found in package"
    exit 1
fi
```

## Implementation Plan

The implementation will be handled by the writing-plans skill, which will create detailed step-by-step tasks for:

1. Modifying package_app.sh for selective file inclusion
2. Enhancing setup.sh with Homebrew/Python installation
3. Adding retry logic and error handling
4. Updating DEPLOYMENT.md documentation
5. Testing on clean macOS system
6. Verification and validation

## Success Criteria

1. ✅ User can copy package to any Mac and run `./setup.sh`
2. ✅ Setup automatically installs all prerequisites
3. ✅ Package contains no user data (db files, backups)
4. ✅ Package contains all practice content
5. ✅ Setup handles failures gracefully with retry options
6. ✅ Database automatically initializes with 14 achievements
7. ✅ App launches successfully after setup

## Future Considerations

**Not in scope for this design:**
- Windows/Linux support (macOS only for now)
- Automatic updates mechanism
- Custom content installation
- Multi-user setup
- Cloud synchronization

**Potential future enhancements:**
- Uninstall script
- Update mechanism (check for new versions)
- Configuration wizard for advanced settings
- Health check command to verify installation
