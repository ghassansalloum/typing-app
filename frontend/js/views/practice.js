/**
 * Practice View - Main typing interface
 */

import { api } from '../core/api.js';
import { state } from '../core/state.js';
import { TypingArea } from '../components/typing-area.js';
import { VirtualKeyboard } from '../components/virtual-keyboard.js';
import achievementPopup from '../components/achievement-popup.js';

export async function practiceView() {
    const mainContent = document.getElementById('main-content');

    // Get current profile
    const profile = state.getCurrentProfile();
    if (!profile) {
        mainContent.innerHTML = `
            <div class="card text-center">
                <h2 class="card-title">⚠️ No Profile Selected</h2>
                <p>Please select a profile to start practicing.</p>
            </div>
        `;
        return;
    }

    // Render practice interface
    mainContent.innerHTML = `
        <div class="practice-container">
            <div class="practice-header">
                <h2 class="card-title">⌨️ Typing Practice</h2>
                <div class="practice-controls">
                    <button id="start-btn" class="btn btn-primary">Start Practice</button>
                    <button id="new-drill-btn" class="btn btn-secondary hidden">Get Adaptive Drill</button>
                </div>
            </div>

            <!-- Typing Area Container -->
            <div id="typing-container"></div>

            <!-- Virtual Keyboard Container -->
            <div id="keyboard-container"></div>

            <!-- Session Complete Card (hidden) -->
            <div id="session-complete-card" class="session-complete hidden">
                <div class="session-complete-header">
                    <div class="session-complete-icon">🎉</div>
                    <div class="session-complete-title">Great Job!</div>
                    <div class="session-complete-subtitle">Session Complete</div>
                </div>
                <div class="session-stats" id="session-stats-grid">
                    <!-- Stats will be inserted here -->
                </div>
                <div style="text-align: center; margin-top: 2rem;">
                    <button id="practice-again-btn" class="btn btn-primary">
                        Practice Again
                    </button>
                </div>
            </div>
        </div>
    `;

    // Initialize components
    let typingArea = new TypingArea('typing-container');
    const virtualKeyboard = new VirtualKeyboard('keyboard-container');
    virtualKeyboard.render();

    // State
    let currentSession = null;
    let practiceText = '';

    // Button handlers
    const startBtn = document.getElementById('start-btn');
    const newDrillBtn = document.getElementById('new-drill-btn');
    const practiceAgainBtn = document.getElementById('practice-again-btn');

    startBtn.addEventListener('click', async () => {
        await startPracticeSession('free_practice');
    });

    newDrillBtn.addEventListener('click', async () => {
        await startPracticeSession('drill');
    });

    practiceAgainBtn.addEventListener('click', async () => {
        hideSessionComplete();
        await startPracticeSession('free_practice');
    });

    // Start practice session
    async function startPracticeSession(sessionType) {
        try {
            // Destroy previous typing area if it exists
            if (typingArea) {
                console.log('Destroying previous typing area...');
                typingArea.destroy();
            }

            // Create new typing area
            typingArea = new TypingArea('typing-container');

            // Get practice text
            if (sessionType === 'drill') {
                // Get adaptive drill
                const drill = await api.generateDrill(profile.id, 200);
                practiceText = drill.text;
            } else {
                // Get random content
                const content = await api.getRandomContent();
                practiceText = content.text;
            }

            // Start session on backend
            currentSession = await api.startSession(profile.id, sessionType);
            state.setCurrentSession(currentSession);

            // Initialize typing area
            typingArea.init(
                practiceText,
                handleSessionComplete,
                handleStatsUpdate
            );

            // Start typing
            typingArea.start();

            // Update UI
            startBtn.classList.add('hidden');
            newDrillBtn.classList.remove('hidden');
            hideSessionComplete();

            console.log('New practice session started successfully');

        } catch (error) {
            console.error('Error starting practice session:', error);
            alert('Failed to start practice session. Please try again.');
        }
    }

    // Handle stats update during typing
    function handleStatsUpdate(stats) {
        // Highlight next expected key on virtual keyboard
        if (typingArea.currentIndex < practiceText.length) {
            const nextKey = practiceText[typingArea.currentIndex];
            virtualKeyboard.highlightExpectedKey(nextKey);
        }

        // Update keyboard based on last keystroke
        if (typingArea.keystrokes.length > 0) {
            const lastKeystroke = typingArea.keystrokes[typingArea.keystrokes.length - 1];
            virtualKeyboard.highlightKey(lastKeystroke.key, lastKeystroke.correct);
        }
    }

    // Handle session completion
    async function handleSessionComplete(results) {
        console.log('Session completion results:', results);
        console.log('Current session:', currentSession);

        try {
            // Complete session on backend
            console.log('Calling completeSession API...');
            const completedSession = await api.completeSession(currentSession.id, results);
            console.log('Session completed:', completedSession);

            // Update profile stats (refetch)
            const updatedProfile = await api.getProfile(profile.id);
            state.setCurrentProfile(updatedProfile);

            // Check for achievement unlocks
            try {
                const achievementData = await api.checkAchievements(profile.id);
                console.log('Achievement check:', achievementData);

                if (achievementData.newly_unlocked && achievementData.newly_unlocked.length > 0) {
                    // Show achievement popups
                    achievementPopup.showMultiple(achievementData.newly_unlocked);
                }
            } catch (achievementError) {
                console.error('Error checking achievements:', achievementError);
                // Don't fail the whole session if achievement check fails
            }

            // Show completion card
            showSessionComplete(results);

            // Reset UI
            startBtn.classList.remove('hidden');
            newDrillBtn.classList.add('hidden');
            virtualKeyboard.clearHighlight();

        } catch (error) {
            console.error('Error completing session:', error);
            console.error('Error details:', error.message, error.stack);
            alert(`Failed to save session results: ${error.message}`);
        }
    }

    // Show session complete card
    function showSessionComplete(results) {
        const card = document.getElementById('session-complete-card');
        const statsGrid = document.getElementById('session-stats-grid');

        console.log('Showing completion with results:', results);

        // Format duration (using snake_case field names)
        const minutes = Math.floor(results.duration_seconds / 60);
        const seconds = Math.floor(results.duration_seconds % 60);
        const durationText = `${minutes}:${seconds.toString().padStart(2, '0')}`;

        statsGrid.innerHTML = `
            <div class="session-stat">
                <span class="session-stat-value">${results.wpm}</span>
                <span class="session-stat-label">WPM</span>
            </div>
            <div class="session-stat">
                <span class="session-stat-value">${results.accuracy}%</span>
                <span class="session-stat-label">Accuracy</span>
            </div>
            <div class="session-stat">
                <span class="session-stat-value">${durationText}</span>
                <span class="session-stat-label">Time</span>
            </div>
            <div class="session-stat">
                <span class="session-stat-value">${results.total_characters}</span>
                <span class="session-stat-label">Characters</span>
            </div>
        `;

        card.classList.remove('hidden');

        // Scroll to completion card
        card.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    // Hide session complete card
    function hideSessionComplete() {
        const card = document.getElementById('session-complete-card');
        card.classList.add('hidden');
    }
}
