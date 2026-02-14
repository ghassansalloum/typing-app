/**
 * Settings View - Profile management and settings
 */

import { api } from '../core/api.js';
import { state } from '../core/state.js';
import { router } from '../core/router.js';

export async function settingsView() {
    const mainContent = document.getElementById('main-content');

    // Get current profile
    const profile = state.getCurrentProfile();
    if (!profile) {
        mainContent.innerHTML = `
            <div class="card text-center">
                <h2 class="card-title">⚠️ No Profile Selected</h2>
                <p>Please select a profile to view settings.</p>
            </div>
        `;
        return;
    }

    // Show loading
    mainContent.innerHTML = `
        <div class="settings-container">
            <div class="settings-header">
                <h2 class="card-title">⚙️ Profile Settings</h2>
            </div>
            <div class="loading-message">Loading settings...</div>
        </div>
    `;

    try {
        // Fetch profile stats
        const [stats, overview] = await Promise.all([
            api.getProfileStats(profile.id),
            api.getOverview(profile.id)
        ]);

        renderSettings(profile, stats, overview);

    } catch (error) {
        console.error('Error loading settings:', error);
        mainContent.innerHTML = `
            <div class="card text-center">
                <h2 class="card-title">❌ Error Loading Settings</h2>
                <p>${error.message}</p>
            </div>
        `;
    }
}

function renderSettings(profile, stats, overview) {
    const mainContent = document.getElementById('main-content');

    // Format practice time
    const hours = Math.floor(overview.total_practice_time / 3600);
    const minutes = Math.floor((overview.total_practice_time % 3600) / 60);
    const timeText = hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;

    mainContent.innerHTML = `
        <div class="settings-container">
            <div class="settings-header">
                <h2 class="card-title">⚙️ Profile Settings</h2>
                <p class="settings-subtitle">Manage your profile and view detailed statistics</p>
            </div>

            <!-- Profile Information -->
            <div class="settings-section">
                <h3 class="section-title">Profile Information</h3>
                <div class="card">
                    <div class="settings-group">
                        <label class="settings-label">Profile Name</label>
                        <div class="settings-input-group">
                            <input type="text" id="profile-name-input" class="input-text" value="${profile.name}" />
                            <button id="save-name-btn" class="btn btn-primary">Save Name</button>
                        </div>
                        <div id="name-status" class="settings-status"></div>
                    </div>

                    <div class="settings-group">
                        <label class="settings-label">Profile ID</label>
                        <div class="settings-value">${profile.id}</div>
                    </div>

                    <div class="settings-group">
                        <label class="settings-label">Created</label>
                        <div class="settings-value">${new Date(profile.created_at).toLocaleDateString()}</div>
                    </div>

                    <div class="settings-group">
                        <label class="settings-label">Current Level</label>
                        <div class="settings-value">Level ${profile.current_level}</div>
                    </div>
                </div>
            </div>

            <!-- Statistics Summary -->
            <div class="settings-section">
                <h3 class="section-title">Statistics Summary</h3>
                <div class="stats-grid">
                    <div class="stat-card">
                        <div class="stat-card-icon">⌨️</div>
                        <div class="stat-card-value">${overview.total_sessions}</div>
                        <div class="stat-card-label">Total Sessions</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-card-icon">⚡</div>
                        <div class="stat-card-value">${overview.best_wpm}</div>
                        <div class="stat-card-label">Best WPM</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-card-icon">🎯</div>
                        <div class="stat-card-value">${overview.best_accuracy}%</div>
                        <div class="stat-card-label">Best Accuracy</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-card-icon">⏱️</div>
                        <div class="stat-card-value">${timeText}</div>
                        <div class="stat-card-label">Practice Time</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-card-icon">🔥</div>
                        <div class="stat-card-value">${profile.streak_days}</div>
                        <div class="stat-card-label">Day Streak</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-card-icon">📊</div>
                        <div class="stat-card-value">${overview.avg_wpm}</div>
                        <div class="stat-card-label">Avg WPM</div>
                    </div>
                </div>
            </div>

            <!-- Danger Zone -->
            <div class="settings-section">
                <h3 class="section-title" style="color: var(--error-color);">⚠️ Danger Zone</h3>
                <div class="card danger-zone">
                    <div class="danger-zone-content">
                        <div>
                            <h4 style="margin: 0 0 8px 0; color: var(--error-color);">Delete Profile</h4>
                            <p style="margin: 0; color: var(--text-secondary); font-size: 0.9rem;">
                                Permanently delete this profile and all associated data including sessions, achievements, and statistics. This action cannot be undone.
                            </p>
                        </div>
                        <button id="delete-profile-btn" class="btn btn-danger">Delete Profile</button>
                    </div>
                </div>
            </div>
        </div>
    `;

    // Add event listeners
    setupEventListeners(profile);
}

function setupEventListeners(profile) {
    // Save name button
    document.getElementById('save-name-btn').addEventListener('click', async () => {
        const nameInput = document.getElementById('profile-name-input');
        const statusEl = document.getElementById('name-status');
        const newName = nameInput.value.trim();

        if (!newName) {
            statusEl.style.color = 'var(--error-color)';
            statusEl.textContent = '❌ Name cannot be empty';
            return;
        }

        if (newName === profile.name) {
            statusEl.style.color = 'var(--text-secondary)';
            statusEl.textContent = 'No changes made';
            return;
        }

        try {
            statusEl.textContent = 'Saving...';
            statusEl.style.color = 'var(--text-secondary)';

            // Update profile name via API
            const response = await fetch(`http://127.0.0.1:8000/api/profiles/${profile.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name: newName })
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.detail || 'Failed to update name');
            }

            const updatedProfile = await response.json();
            state.setCurrentProfile(updatedProfile);

            // Update profile display in header
            document.querySelector('.current-profile').textContent = updatedProfile.name;

            statusEl.style.color = 'var(--success-color)';
            statusEl.textContent = '✅ Name updated successfully!';
            setTimeout(() => statusEl.textContent = '', 3000);

        } catch (error) {
            statusEl.style.color = 'var(--error-color)';
            statusEl.textContent = `❌ Failed: ${error.message}`;
        }
    });

    // Delete profile button
    document.getElementById('delete-profile-btn').addEventListener('click', async () => {
        const confirmed = confirm(
            `⚠️ WARNING: Delete profile "${profile.name}"?\n\n` +
            `This will permanently delete:\n` +
            `• All practice sessions\n` +
            `• All unlocked achievements\n` +
            `• All statistics and progress\n\n` +
            `This action CANNOT be undone!\n\n` +
            `Type the profile name to confirm deletion.`
        );

        if (!confirmed) return;

        const confirmName = prompt(`Type "${profile.name}" to confirm deletion:`);

        if (confirmName !== profile.name) {
            alert('Profile name does not match. Deletion cancelled.');
            return;
        }

        try {
            await api.deleteProfile(profile.id);

            // Clear current profile
            state.setCurrentProfile(null);

            // Show success message
            alert('✅ Profile deleted successfully');

            // Redirect to profile selector
            window.location.reload();

        } catch (error) {
            alert(`❌ Failed to delete profile: ${error.message}`);
        }
    });
}
