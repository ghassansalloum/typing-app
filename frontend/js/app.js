/**
 * Main Application Entry Point
 */

import { api } from './core/api.js';
import { state } from './core/state.js';
import { router } from './core/router.js';

// Import views (will be created in next tasks)
// import { homeView } from './views/home.js';
// import { practiceView } from './views/practice.js';
// import { analyticsView } from './views/analytics.js';
// import { achievementsView } from './views/achievements.js';

/**
 * Initialize the application
 */
async function init() {
    console.log('🚀 Initializing Typing Practice App...');

    // Setup profile selector
    setupProfileSelector();

    // Check if user has a profile selected
    const currentProfile = state.getCurrentProfile();
    if (currentProfile) {
        await loadProfile(currentProfile.id);
        showNavigation();
    } else {
        showProfileModal();
    }

    // Register routes (temporary placeholders)
    router.register('home', homeViewPlaceholder);
    router.register('practice', practiceViewPlaceholder);
    router.register('analytics', analyticsViewPlaceholder);
    router.register('achievements', achievementsViewPlaceholder);

    // Handle initial route
    router.handleRoute();

    console.log('✅ App initialized successfully');
}

/**
 * Setup profile selector click handler
 */
function setupProfileSelector() {
    const profileSelector = document.getElementById('profile-selector');
    if (profileSelector) {
        profileSelector.addEventListener('click', showProfileModal);
    }
}

/**
 * Show profile selection modal
 */
async function showProfileModal() {
    const modal = document.getElementById('profile-modal');
    const profileList = document.getElementById('profile-list');
    const createBtn = document.getElementById('create-profile-btn');
    const nameInput = document.getElementById('new-profile-name');

    if (!modal || !profileList) return;

    // Load profiles
    try {
        const profiles = await api.getProfiles();
        state.setProfiles(profiles);

        // Render profile list
        profileList.innerHTML = profiles.map(profile => `
            <div class="profile-item" data-profile-id="${profile.id}">
                <div class="profile-info">
                    <div class="profile-name">${profile.name}</div>
                    <div class="profile-meta">Level ${profile.current_level} • ${profile.streak_days}🔥 streak</div>
                </div>
            </div>
        `).join('');

        // Add click handlers
        profileList.querySelectorAll('.profile-item').forEach(item => {
            item.addEventListener('click', async () => {
                const profileId = parseInt(item.dataset.profileId);
                await selectProfile(profileId);
                modal.classList.add('hidden');
            });
        });

        // Create profile handler
        createBtn.onclick = async () => {
            const name = nameInput.value.trim();
            if (name) {
                try {
                    const newProfile = await api.createProfile(name);
                    await selectProfile(newProfile.id);
                    modal.classList.add('hidden');
                    nameInput.value = '';
                } catch (error) {
                    alert(`Error creating profile: ${error.message}`);
                }
            }
        };

        // Enter key handler
        nameInput.onkeypress = (e) => {
            if (e.key === 'Enter') {
                createBtn.click();
            }
        };

        modal.classList.remove('hidden');
    } catch (error) {
        console.error('Error loading profiles:', error);
        alert('Failed to load profiles. Make sure the server is running.');
    }
}

/**
 * Select a profile
 */
async function selectProfile(profileId) {
    await loadProfile(profileId);
    showNavigation();
    router.navigate('home');
}

/**
 * Load profile data
 */
async function loadProfile(profileId) {
    try {
        const profile = await api.getProfile(profileId);
        state.setCurrentProfile(profile);

        // Update UI
        updateProfileDisplay(profile);
    } catch (error) {
        console.error('Error loading profile:', error);
        throw error;
    }
}

/**
 * Update profile display in header
 */
function updateProfileDisplay(profile) {
    const currentProfileEl = document.querySelector('.current-profile');
    const userStatsEl = document.getElementById('user-stats');
    const userLevelEl = document.getElementById('user-level');
    const userStreakEl = document.getElementById('user-streak');

    if (currentProfileEl) {
        currentProfileEl.textContent = profile.name;
    }

    if (userStatsEl) {
        userStatsEl.classList.remove('hidden');
    }

    if (userLevelEl) {
        userLevelEl.textContent = profile.current_level;
    }

    if (userStreakEl) {
        userStreakEl.textContent = `${profile.streak_days}🔥`;
    }
}

/**
 * Show navigation
 */
function showNavigation() {
    const nav = document.getElementById('app-nav');
    if (nav) {
        nav.classList.remove('hidden');
    }
}

// ==================== Temporary View Placeholders ====================

function homeViewPlaceholder() {
    const mainContent = document.getElementById('main-content');
    mainContent.innerHTML = `
        <div class="card text-center">
            <h2 class="card-title">🏠 Welcome to Typing Practice!</h2>
            <p class="card-subtitle">Choose an option below to get started</p>

            <div class="stats-grid mt-xl">
                <div class="stat-card">
                    <div class="stat-card-icon">⌨️</div>
                    <div class="stat-card-value">--</div>
                    <div class="stat-card-label">Sessions</div>
                </div>
                <div class="stat-card">
                    <div class="stat-card-icon">⚡</div>
                    <div class="stat-card-value">--</div>
                    <div class="stat-card-label">Avg WPM</div>
                </div>
                <div class="stat-card">
                    <div class="stat-card-icon">🎯</div>
                    <div class="stat-card-value">--</div>
                    <div class="stat-card-label">Accuracy</div>
                </div>
                <div class="stat-card">
                    <div class="stat-card-icon">🏆</div>
                    <div class="stat-card-value">--</div>
                    <div class="stat-card-label">Achievements</div>
                </div>
            </div>

            <div style="margin-top: 2rem;">
                <a href="#/practice" class="btn btn-primary" style="font-size: 1.2rem; padding: 1rem 2rem;">
                    Start Practice Session
                </a>
            </div>
        </div>
    `;
}

function practiceViewPlaceholder() {
    const mainContent = document.getElementById('main-content');
    mainContent.innerHTML = `
        <div class="card text-center">
            <h2 class="card-title">⌨️ Practice View</h2>
            <p>Typing interface will be implemented in Task #8</p>
        </div>
    `;
}

function analyticsViewPlaceholder() {
    const mainContent = document.getElementById('main-content');
    mainContent.innerHTML = `
        <div class="card text-center">
            <h2 class="card-title">📊 Analytics View</h2>
            <p>Analytics dashboard will be implemented later</p>
        </div>
    `;
}

function achievementsViewPlaceholder() {
    const mainContent = document.getElementById('main-content');
    mainContent.innerHTML = `
        <div class="card text-center">
            <h2 class="card-title">🏆 Achievements View</h2>
            <p>Achievements gallery will be implemented later</p>
        </div>
    `;
}

// Start the app when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
