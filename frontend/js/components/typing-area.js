/**
 * Typing Area Component
 * High-performance typing interface with <5ms latency
 */

export class TypingArea {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        this.text = '';
        this.currentIndex = 0;
        this.keystrokes = [];
        this.errors = {};
        this.startTime = null;
        this.isActive = false;
        this.wasActiveBeforeBlur = false;  // Track if we should resume on focus

        // Performance tracking
        this.lastKeystrokeTime = 0;

        // Stats
        this.totalCharacters = 0;
        this.correctCharacters = 0;
        this.incorrectCharacters = 0;

        // Callbacks
        this.onComplete = null;
        this.onStatsUpdate = null;
    }

    /**
     * Initialize typing area with text
     */
    init(text, onComplete, onStatsUpdate) {
        this.text = text;
        this.currentIndex = 0;
        this.keystrokes = [];
        this.errors = {};
        this.startTime = null;
        this.isActive = false;
        this.totalCharacters = 0;
        this.correctCharacters = 0;
        this.incorrectCharacters = 0;

        this.onComplete = onComplete;
        this.onStatsUpdate = onStatsUpdate;

        this.render();
        this.attachEventListeners();
        this.focus();
    }

    /**
     * Render the typing area
     */
    render() {
        this.container.innerHTML = `
            <div class="typing-area">
                <div class="typing-text" id="typing-text"></div>
                <div class="typing-stats">
                    <div class="typing-stat">
                        <span class="typing-stat-value" id="live-wpm">0</span>
                        <span class="typing-stat-label">WPM</span>
                    </div>
                    <div class="typing-stat">
                        <span class="typing-stat-value" id="live-accuracy">100</span>
                        <span class="typing-stat-label">Accuracy %</span>
                    </div>
                    <div class="typing-stat">
                        <span class="typing-stat-value" id="live-progress">0</span>
                        <span class="typing-stat-label">Progress %</span>
                    </div>
                </div>
            </div>
        `;

        this.renderText();
    }

    /**
     * Render text with character spans
     */
    renderText() {
        const textEl = document.getElementById('typing-text');
        if (!textEl) return;

        const chars = this.text.split('').map((char, index) => {
            let className = 'char';

            if (index === this.currentIndex) {
                className += ' current';
            } else if (index < this.currentIndex) {
                const keystroke = this.keystrokes[index];
                if (keystroke && keystroke.correct) {
                    className += ' correct';
                } else if (keystroke && !keystroke.correct) {
                    className += ' incorrect';
                }
            }

            // Escape HTML special characters
            const displayChar = char === ' ' ? '&nbsp;' : char
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;');

            return `<span class="${className}" data-index="${index}">${displayChar}</span>`;
        });

        textEl.innerHTML = chars.join('');
    }

    /**
     * Attach event listeners
     */
    attachEventListeners() {
        // Store bound handler for cleanup
        this.boundKeyDownHandler = this.handleKeyDown.bind(this);
        this.boundKeypressHandler = (e) => {
            if (this.isActive) {
                e.preventDefault();
            }
        };
        this.boundBlurHandler = () => {
            if (this.isActive) {
                console.log('Window lost focus, pausing typing...');
                this.wasActiveBeforeBlur = true;
                this.pause();
            }
        };
        this.boundFocusHandler = () => {
            if (this.wasActiveBeforeBlur && !this.isActive) {
                console.log('Window gained focus, resuming typing...');
                this.wasActiveBeforeBlur = false;
                this.resume();
            }
        };

        // Use keydown for fastest response
        document.addEventListener('keydown', this.boundKeyDownHandler);

        // Prevent default on keypress to avoid typing in other elements
        document.addEventListener('keypress', this.boundKeypressHandler);

        // Handle focus loss/gain
        window.addEventListener('blur', this.boundBlurHandler);
        window.addEventListener('focus', this.boundFocusHandler);
    }

    /**
     * Handle key press (CRITICAL: <5ms latency)
     */
    handleKeyDown(event) {
        if (!this.isActive) return;

        const key = event.key;
        const timestamp = performance.now();

        // Measure latency (for debugging)
        if (this.lastKeystrokeTime > 0) {
            const latency = timestamp - this.lastKeystrokeTime;
            if (latency > 5) {
                console.warn(`Keystroke latency: ${latency.toFixed(2)}ms`);
            }
        }
        this.lastKeystrokeTime = timestamp;

        // Ignore special keys except Backspace
        if (key.length > 1 && key !== 'Backspace') {
            return;
        }

        event.preventDefault();

        // Start timer on first keystroke
        if (!this.startTime) {
            this.startTime = timestamp;
        }

        // Handle backspace
        if (key === 'Backspace') {
            if (this.currentIndex > 0) {
                this.currentIndex--;
                this.keystrokes.pop();
                this.updateCharacterHighlight();
            }
            return;
        }

        // Check if keystroke is correct
        const expected = this.text[this.currentIndex];
        const isCorrect = key === expected;

        // Record keystroke
        this.keystrokes.push({
            key,
            expected,
            correct: isCorrect,
            timestamp: timestamp - this.startTime,
        });

        // Update stats
        this.totalCharacters++;
        if (isCorrect) {
            this.correctCharacters++;
        } else {
            this.incorrectCharacters++;

            // Track errors for analytics
            const errorKey = expected;
            this.errors[errorKey] = (this.errors[errorKey] || 0) + 1;
        }

        // Move to next character
        this.currentIndex++;

        // Update UI (optimized for performance)
        this.updateCharacterHighlight();
        this.updateLiveStats();

        // Check if complete
        if (this.currentIndex >= this.text.length) {
            this.complete();
        }
    }

    /**
     * Update character highlighting (optimized for speed)
     */
    updateCharacterHighlight() {
        // Only update the affected characters (previous, current)
        const prevIndex = this.currentIndex - 1;
        const currentIndex = this.currentIndex;

        // Update previous character
        if (prevIndex >= 0) {
            const prevChar = document.querySelector(`[data-index="${prevIndex}"]`);
            if (prevChar) {
                const keystroke = this.keystrokes[prevIndex];
                prevChar.className = `char ${keystroke && keystroke.correct ? 'correct' : 'incorrect'}`;
            }
        }

        // Update current character
        if (currentIndex < this.text.length) {
            const currentChar = document.querySelector(`[data-index="${currentIndex}"]`);
            if (currentChar) {
                currentChar.className = 'char current';
            }
        }

        // Remove 'current' from previous current
        if (prevIndex >= 0) {
            const oldCurrent = document.querySelector(`[data-index="${prevIndex}"]`);
            if (oldCurrent && oldCurrent.classList.contains('current')) {
                oldCurrent.classList.remove('current');
            }
        }
    }

    /**
     * Update live statistics display
     */
    updateLiveStats() {
        if (!this.onStatsUpdate) return;

        const elapsedMinutes = (performance.now() - this.startTime) / 60000;
        const wpm = elapsedMinutes > 0 ? Math.round((this.correctCharacters / 5) / elapsedMinutes) : 0;
        const accuracy = this.totalCharacters > 0
            ? Math.round((this.correctCharacters / this.totalCharacters) * 100)
            : 100;
        const progress = Math.round((this.currentIndex / this.text.length) * 100);

        // Update display
        const wpmEl = document.getElementById('live-wpm');
        const accuracyEl = document.getElementById('live-accuracy');
        const progressEl = document.getElementById('live-progress');

        if (wpmEl) wpmEl.textContent = wpm;
        if (accuracyEl) accuracyEl.textContent = accuracy;
        if (progressEl) progressEl.textContent = progress;

        // Call callback
        this.onStatsUpdate({
            wpm,
            accuracy,
            progress,
            correctCharacters: this.correctCharacters,
            incorrectCharacters: this.incorrectCharacters,
            totalCharacters: this.totalCharacters,
        });
    }

    /**
     * Complete typing session
     */
    complete() {
        this.isActive = false;
        const endTime = performance.now();
        const durationSeconds = (endTime - this.startTime) / 1000;
        const wpm = Math.round((this.correctCharacters / 5) / (durationSeconds / 60));
        const accuracy = Math.round((this.correctCharacters / this.totalCharacters) * 100);

        if (this.onComplete) {
            this.onComplete({
                duration_seconds: Math.floor(durationSeconds),  // Convert to integer
                total_characters: this.totalCharacters,
                correct_characters: this.correctCharacters,
                incorrect_characters: this.incorrectCharacters,
                wpm: Math.round(wpm),
                accuracy: Math.round(accuracy),
                keystroke_data: this.keystrokes,
                error_analysis: this.errors,
            });
        }
    }

    /**
     * Start typing (activate)
     */
    start() {
        this.isActive = true;
        this.focus();
    }

    /**
     * Pause typing
     */
    pause() {
        this.isActive = false;
    }

    /**
     * Resume typing
     */
    resume() {
        this.isActive = true;
        this.focus();
    }

    /**
     * Focus the typing area
     */
    focus() {
        // Set focus to typing text area
        const textEl = document.getElementById('typing-text');
        if (textEl) {
            textEl.focus();
            textEl.setAttribute('tabindex', '0');
        }
    }

    /**
     * Destroy and cleanup
     */
    destroy() {
        this.isActive = false;

        // Remove all event listeners
        if (this.boundKeyDownHandler) {
            document.removeEventListener('keydown', this.boundKeyDownHandler);
        }
        if (this.boundKeypressHandler) {
            document.removeEventListener('keypress', this.boundKeypressHandler);
        }
        if (this.boundBlurHandler) {
            window.removeEventListener('blur', this.boundBlurHandler);
        }
        if (this.boundFocusHandler) {
            window.removeEventListener('focus', this.boundFocusHandler);
        }

        console.log('TypingArea destroyed and cleaned up');
    }
}
