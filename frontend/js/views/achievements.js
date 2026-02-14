/**
 * Achievements View - Display achievement gallery
 */

import { api } from '../core/api.js';
import { state } from '../core/state.js';

export async function achievementsView() {
    const mainContent = document.getElementById('main-content');

    // Get current profile
    const profile = state.getCurrentProfile();
    if (!profile) {
        mainContent.innerHTML = `
            <div class="card text-center">
                <h2 class="card-title">⚠️ No Profile Selected</h2>
                <p>Please select a profile to view achievements.</p>
            </div>
        `;
        return;
    }

    // Show loading
    mainContent.innerHTML = `
        <div class="achievements-container">
            <div class="achievements-header">
                <h2 class="card-title">🏆 Achievements</h2>
                <p class="achievements-subtitle">Unlock achievements by practicing and improving your typing skills!</p>
            </div>
            <div class="loading-message">Loading achievements...</div>
        </div>
    `;

    try {
        // Fetch all achievements and unlocked status
        const [allAchievements, unlockedAchievements] = await Promise.all([
            api.getAchievements(),
            api.getUnlockedAchievements(profile.id)
        ]);

        // Create a set of unlocked achievement codes
        const unlockedCodes = new Set(unlockedAchievements.map(a => a.code));

        // Group achievements by category
        const grouped = {
            speed: [],
            accuracy: [],
            consistency: [],
            milestone: []
        };

        allAchievements.forEach(achievement => {
            const isUnlocked = unlockedCodes.has(achievement.code);
            const unlockedData = isUnlocked
                ? unlockedAchievements.find(a => a.code === achievement.code)
                : null;

            grouped[achievement.category].push({
                ...achievement,
                unlocked: isUnlocked,
                unlocked_at: unlockedData?.unlocked_at || null
            });
        });

        // Render achievements
        renderAchievements(grouped, unlockedCodes.size, allAchievements.length);

    } catch (error) {
        console.error('Error loading achievements:', error);
        mainContent.innerHTML = `
            <div class="card text-center">
                <h2 class="card-title">❌ Error Loading Achievements</h2>
                <p>${error.message}</p>
            </div>
        `;
    }
}

function renderAchievements(grouped, unlockedCount, totalCount) {
    const mainContent = document.getElementById('main-content');

    const categoryNames = {
        speed: '⚡ Speed',
        accuracy: '🎯 Accuracy',
        consistency: '🔥 Consistency',
        milestone: '🌟 Milestones'
    };

    const categorySections = Object.entries(grouped).map(([category, achievements]) => {
        const achievementCards = achievements.map(ach => {
            const unlockedClass = ach.unlocked ? 'unlocked' : 'locked';
            const unlockedDate = ach.unlocked && ach.unlocked_at
                ? `<div class="achievement-date">Unlocked ${new Date(ach.unlocked_at).toLocaleDateString()}</div>`
                : '';

            return `
                <div class="achievement-card ${unlockedClass}">
                    <div class="achievement-card-icon">${ach.unlocked ? ach.icon : '🔒'}</div>
                    <div class="achievement-card-content">
                        <div class="achievement-card-name">${ach.name}</div>
                        <div class="achievement-card-description">${ach.description}</div>
                        ${unlockedDate}
                        <div class="achievement-card-xp">+${ach.xp_reward} XP</div>
                    </div>
                </div>
            `;
        }).join('');

        return `
            <div class="achievement-category">
                <h3 class="achievement-category-title">${categoryNames[category]}</h3>
                <div class="achievement-grid">
                    ${achievementCards}
                </div>
            </div>
        `;
    }).join('');

    mainContent.innerHTML = `
        <div class="achievements-container">
            <div class="achievements-header">
                <h2 class="card-title">🏆 Achievements</h2>
                <p class="achievements-subtitle">Unlock achievements by practicing and improving your typing skills!</p>
                <div class="achievements-progress">
                    <div class="achievements-progress-text">
                        <strong>${unlockedCount}</strong> of <strong>${totalCount}</strong> achievements unlocked
                    </div>
                    <div class="progress-bar">
                        <div class="progress-fill" style="width: ${(unlockedCount / totalCount) * 100}%"></div>
                    </div>
                </div>
            </div>
            ${categorySections}
        </div>
    `;
}
