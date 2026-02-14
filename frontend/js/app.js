/**
 * Main Application Entry Point
 */

import { api } from './core/api.js';
import { state } from './core/state.js';
import { router } from './core/router.js';

// Import views
import { practiceView } from './views/practice.js';
import { achievementsView } from './views/achievements.js';
import { analyticsView } from './views/analytics.js';
import { settingsView } from './views/settings.js';
// import { homeView } from './views/home.js';

/**
 * Initialize the application
 */
async function init() {
    console.log('🚀 Initializing Typing Practice App...');

    // Setup profile selector
    setupProfileSelector();

    // Check if user has a profile selected
    const currentProfile = state.getCurrentProfile();
    console.log('Current profile from state:', currentProfile);

    if (currentProfile) {
        console.log('Profile exists, loading it...');
        try {
            await loadProfile(currentProfile.id);
            showNavigation();
        } catch (error) {
            console.error('Failed to load profile:', error);
            // Profile doesn't exist anymore, clear it and show modal
            state.setCurrentProfile(null);
            showProfileModal();
        }
    } else {
        console.log('No profile, showing modal...');
        showProfileModal();
    }

    // Register routes
    router.register('home', homeViewPlaceholder);
    router.register('practice', practiceView);  // Using real practice view now
    router.register('analytics', analyticsView);  // Using real analytics view now
    router.register('achievements', achievementsView);  // Using real achievements view now
    router.register('settings', settingsView);  // Using real settings view now

    // Handle initial route
    router.handleRoute();

    console.log('✅ App initialized successfully');
}

/**
 * Setup profile selector click handler
 */
function setupProfileSelector() {
    const profileSelector = document.getElementById('profile-selector');
    const dropdown = document.getElementById('profile-dropdown');

    if (!profileSelector) return;

    // Toggle dropdown on click
    profileSelector.addEventListener('click', async (e) => {
        e.stopPropagation();

        // If dropdown is already shown, hide it
        if (!dropdown.classList.contains('hidden')) {
            dropdown.classList.add('hidden');
            return;
        }

        // Load and show dropdown
        await updateProfileDropdown();
        dropdown.classList.remove('hidden');
    });

    // Close dropdown when clicking outside
    document.addEventListener('click', (e) => {
        if (!profileSelector.contains(e.target)) {
            dropdown.classList.add('hidden');
        }
    });
}

/**
 * Update profile dropdown with current profiles
 */
async function updateProfileDropdown() {
    const dropdown = document.getElementById('profile-dropdown');
    if (!dropdown) return;

    try {
        const profiles = await api.getProfiles();
        const currentProfile = state.getCurrentProfile();

        dropdown.innerHTML = `
            ${profiles.map(profile => `
                <div class="dropdown-item ${currentProfile && currentProfile.id === profile.id ? 'active' : ''}"
                     data-profile-id="${profile.id}">
                    <div class="dropdown-profile-info">
                        <div class="dropdown-profile-name">${profile.name}</div>
                        <div class="dropdown-profile-meta">Level ${profile.current_level} • ${profile.streak_days}🔥</div>
                    </div>
                </div>
            `).join('')}
            <div class="dropdown-divider"></div>
            <div class="dropdown-item dropdown-action" id="manage-profiles-btn">
                <span>➕ Manage Profiles...</span>
            </div>
        `;

        // Add click handlers for profile selection
        dropdown.querySelectorAll('.dropdown-item[data-profile-id]').forEach(item => {
            item.addEventListener('click', async (e) => {
                e.stopPropagation();
                const profileId = parseInt(item.dataset.profileId);
                await selectProfile(profileId);
                dropdown.classList.add('hidden');
            });
        });

        // Add handler for manage profiles
        const manageBtn = document.getElementById('manage-profiles-btn');
        if (manageBtn) {
            manageBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                dropdown.classList.add('hidden');
                showProfileModal();
            });
        }

    } catch (error) {
        console.error('Error loading profiles for dropdown:', error);
    }
}

/**
 * Show profile selection modal
 */
async function showProfileModal() {
    console.log('📋 showProfileModal called');
    const modal = document.getElementById('profile-modal');
    const profileList = document.getElementById('profile-list');
    const createBtn = document.getElementById('create-profile-btn');
    const nameInput = document.getElementById('new-profile-name');

    console.log('Elements found:', { modal: !!modal, profileList: !!profileList, createBtn: !!createBtn, nameInput: !!nameInput });

    if (!modal || !profileList) {
        console.error('❌ Modal or profileList not found!');
        return;
    }

    // Load profiles
    try {
        const profiles = await api.getProfiles();
        state.setProfiles(profiles);

        // Render profile list
        profileList.innerHTML = profiles.map(profile => `
            <div class="profile-item" data-profile-id="${profile.id}">
                <div class="profile-info">
                    <div class="profile-name">${profile.name}</div>
                    <div class="profile-meta">Level ${profile.current_level} • ${profile.streak_days}🔥 streak • ${profile.total_practice_time > 0 ? Math.floor(profile.total_practice_time / 60) + 'm' : '0m'} practice</div>
                </div>
                <button class="profile-delete-btn" data-profile-id="${profile.id}" title="Delete profile">
                    🗑️
                </button>
            </div>
        `).join('');

        // Add click handlers for selecting profiles
        profileList.querySelectorAll('.profile-item').forEach(item => {
            item.addEventListener('click', async (e) => {
                // Don't select if clicking delete button
                if (e.target.classList.contains('profile-delete-btn')) {
                    return;
                }
                const profileId = parseInt(item.dataset.profileId);
                await selectProfile(profileId);
                modal.classList.add('hidden');
            });
        });

        // Add delete button handlers
        profileList.querySelectorAll('.profile-delete-btn').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                e.stopPropagation();
                const profileId = parseInt(btn.dataset.profileId);
                const profile = profiles.find(p => p.id === profileId);

                const confirmed = confirm(
                    `Delete profile "${profile.name}"?\n\n` +
                    `This will permanently delete all sessions, achievements, and statistics.\n\n` +
                    `This action cannot be undone!`
                );

                if (!confirmed) return;

                try {
                    await api.deleteProfile(profileId);

                    // If deleted current profile, clear it
                    const currentProfile = state.getCurrentProfile();
                    if (currentProfile && currentProfile.id === profileId) {
                        state.setCurrentProfile(null);
                    }

                    // Reload profile list
                    await showProfileModal();
                } catch (error) {
                    alert(`Failed to delete profile: ${error.message}`);
                }
            });
        });

        // Create profile handler
        console.log('Attaching create button handler...');
        if (createBtn) {
            createBtn.onclick = async () => {
                console.log('✅ Create button clicked!');
                const name = nameInput.value.trim();
                console.log('Name entered:', name);
                if (name) {
                    try {
                        console.log('Creating profile...');
                        const newProfile = await api.createProfile(name);
                        console.log('Profile created:', newProfile);
                        await selectProfile(newProfile.id);
                        modal.classList.add('hidden');
                        nameInput.value = '';
                    } catch (error) {
                        console.error('Error creating profile:', error);
                        alert(`Error creating profile: ${error.message}`);
                    }
                } else {
                    console.warn('No name entered');
                }
            };
            console.log('✅ Button handler attached');
        } else {
            console.error('❌ createBtn is null!');
        }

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

async function homeViewPlaceholder() {
    const mainContent = document.getElementById('main-content');
    const profile = state.getCurrentProfile();

    if (!profile) {
        mainContent.innerHTML = `<div class="card text-center"><p>Please select a profile</p></div>`;
        return;
    }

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

            <div style="margin-top: 3rem; padding-top: 2rem; border-top: 1px solid var(--border-color);">
                <h3 style="margin-bottom: 1rem;">💾 Backup & Export</h3>
                <div style="display: flex; gap: 1rem; justify-content: center; flex-wrap: wrap;">
                    <button id="create-backup-btn" class="btn btn-secondary">Create Backup</button>
                    <button id="export-data-btn" class="btn btn-secondary">Export My Data</button>
                </div>
                <div id="backup-status" style="margin-top: 1rem; color: var(--success-color);"></div>
            </div>
        </div>
    `;

    // Add event listeners
    document.getElementById('create-backup-btn').addEventListener('click', async () => {
        const statusEl = document.getElementById('backup-status');
        try {
            statusEl.textContent = 'Creating backup...';
            const result = await api.createBackup();
            statusEl.textContent = '✅ Backup created successfully!';
            setTimeout(() => statusEl.textContent = '', 3000);
        } catch (error) {
            statusEl.style.color = 'var(--error-color)';
            statusEl.textContent = `❌ Failed: ${error.message}`;
        }
    });

    document.getElementById('export-data-btn').addEventListener('click', async () => {
        const statusEl = document.getElementById('backup-status');
        try {
            statusEl.textContent = 'Exporting data...';
            api.downloadProfileExport(profile.id);
            statusEl.textContent = '✅ Download started!';
            setTimeout(() => statusEl.textContent = '', 3000);
        } catch (error) {
            statusEl.style.color = 'var(--error-color)';
            statusEl.textContent = `❌ Failed: ${error.message}`;
        }
    });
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
