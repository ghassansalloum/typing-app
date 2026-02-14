/**
 * Analytics View - Display progress charts and statistics
 */

import { api } from '../core/api.js';
import { state } from '../core/state.js';

export async function analyticsView() {
    const mainContent = document.getElementById('main-content');

    // Get current profile
    const profile = state.getCurrentProfile();
    if (!profile) {
        mainContent.innerHTML = `
            <div class="card text-center">
                <h2 class="card-title">⚠️ No Profile Selected</h2>
                <p>Please select a profile to view analytics.</p>
            </div>
        `;
        return;
    }

    // Show loading
    mainContent.innerHTML = `
        <div class="analytics-container">
            <div class="analytics-header">
                <h2 class="card-title">📊 Analytics Dashboard</h2>
            </div>
            <div class="loading-message">Loading analytics...</div>
        </div>
    `;

    try {
        // Fetch all analytics data in parallel
        const [overview, progress, errorPatterns, recentSessions] = await Promise.all([
            api.getOverview(profile.id),
            api.getProgress(profile.id, 30),
            api.getErrorPatterns(profile.id),
            api.getRecentSessions(profile.id, 10)
        ]);

        renderAnalytics(overview, progress, errorPatterns, recentSessions);

    } catch (error) {
        console.error('Error loading analytics:', error);
        mainContent.innerHTML = `
            <div class="card text-center">
                <h2 class="card-title">❌ Error Loading Analytics</h2>
                <p>${error.message}</p>
            </div>
        `;
    }
}

function renderAnalytics(overview, progress, errorPatterns, recentSessions) {
    const mainContent = document.getElementById('main-content');

    // Format practice time
    const hours = Math.floor(overview.total_practice_time / 3600);
    const minutes = Math.floor((overview.total_practice_time % 3600) / 60);
    const timeText = hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;

    mainContent.innerHTML = `
        <div class="analytics-container">
            <div class="analytics-header">
                <h2 class="card-title">📊 Analytics Dashboard</h2>
                <p class="analytics-subtitle">Track your progress and identify areas for improvement</p>
            </div>

            <!-- Overview Stats -->
            <div class="stats-grid">
                <div class="stat-card">
                    <div class="stat-card-icon">⌨️</div>
                    <div class="stat-card-value">${overview.total_sessions}</div>
                    <div class="stat-card-label">Total Sessions</div>
                    <div class="stat-card-meta">${overview.recent_sessions} in last 7 days</div>
                </div>
                <div class="stat-card">
                    <div class="stat-card-icon">⚡</div>
                    <div class="stat-card-value">${overview.best_wpm}</div>
                    <div class="stat-card-label">Best WPM</div>
                    <div class="stat-card-meta">Avg: ${overview.avg_wpm} WPM</div>
                </div>
                <div class="stat-card">
                    <div class="stat-card-icon">🎯</div>
                    <div class="stat-card-value">${overview.best_accuracy}%</div>
                    <div class="stat-card-label">Best Accuracy</div>
                    <div class="stat-card-meta">Avg: ${overview.avg_accuracy}%</div>
                </div>
                <div class="stat-card">
                    <div class="stat-card-icon">⏱️</div>
                    <div class="stat-card-value">${timeText}</div>
                    <div class="stat-card-label">Practice Time</div>
                    <div class="stat-card-meta">Level ${overview.current_level}</div>
                </div>
            </div>

            <!-- Progress Chart -->
            <div class="analytics-section">
                <h3 class="section-title">📈 Progress Over Time</h3>
                ${renderProgressChart(progress.data)}
            </div>

            <!-- Error Patterns -->
            <div class="analytics-section">
                <h3 class="section-title">🎯 Problem Keys</h3>
                ${renderErrorPatterns(errorPatterns)}
            </div>

            <!-- Recent Sessions -->
            <div class="analytics-section">
                <h3 class="section-title">📝 Recent Sessions</h3>
                ${renderRecentSessions(recentSessions)}
            </div>
        </div>
    `;
}

function renderProgressChart(data) {
    if (!data || data.length === 0) {
        return '<div class="card"><p class="text-center">No practice data yet. Complete some sessions to see your progress!</p></div>';
    }

    // Calculate max values for scaling
    const maxWpm = Math.max(...data.map(d => d.avg_wpm), 50); // At least 50 for scale
    const maxAccuracy = 100;

    // Generate chart bars
    const chartBars = data.map((day, index) => {
        const wpmHeight = (day.avg_wpm / maxWpm) * 100;
        const accuracyHeight = (day.avg_accuracy / maxAccuracy) * 100;
        const date = new Date(day.date);
        const dateLabel = `${date.getMonth() + 1}/${date.getDate()}`;

        return `
            <div class="chart-bar-group">
                <div class="chart-bars">
                    <div class="chart-bar chart-bar-wpm" style="height: ${wpmHeight}%" title="WPM: ${day.avg_wpm}"></div>
                    <div class="chart-bar chart-bar-accuracy" style="height: ${accuracyHeight}%" title="Accuracy: ${day.avg_accuracy}%"></div>
                </div>
                <div class="chart-label">${dateLabel}</div>
            </div>
        `;
    }).join('');

    return `
        <div class="card">
            <div class="chart-legend">
                <div class="legend-item">
                    <div class="legend-color" style="background-color: var(--primary-color);"></div>
                    <span>WPM</span>
                </div>
                <div class="legend-item">
                    <div class="legend-color" style="background-color: var(--success-color);"></div>
                    <span>Accuracy</span>
                </div>
            </div>
            <div class="progress-chart">
                ${chartBars}
            </div>
        </div>
    `;
}

function renderErrorPatterns(errorPatterns) {
    if (!errorPatterns.error_patterns || errorPatterns.error_patterns.length === 0) {
        return '<div class="card"><p class="text-center">No error data yet. Complete some practice sessions to identify problem keys!</p></div>';
    }

    const errorBars = errorPatterns.error_patterns.map(error => `
        <div class="error-pattern-item">
            <div class="error-key">${escapeHtml(error.key)}</div>
            <div class="error-bar-container">
                <div class="error-bar" style="width: ${error.percentage}%"></div>
            </div>
            <div class="error-count">${error.error_count} errors (${error.percentage}%)</div>
        </div>
    `).join('');

    const recommendations = errorPatterns.recommendations && errorPatterns.recommendations.length > 0
        ? `
            <div class="recommendations">
                <h4 class="recommendations-title">💡 Recommendations</h4>
                <ul class="recommendations-list">
                    ${errorPatterns.recommendations.map(rec => `<li>${rec}</li>`).join('')}
                </ul>
            </div>
        `
        : '';

    return `
        <div class="card">
            <p class="card-subtitle">Based on your last ${errorPatterns.sessions_analyzed} sessions</p>
            <div class="error-patterns">
                ${errorBars}
            </div>
            ${recommendations}
        </div>
    `;
}

function renderRecentSessions(sessions) {
    if (!sessions || sessions.length === 0) {
        return '<div class="card"><p class="text-center">No sessions yet. Start practicing to see your history!</p></div>';
    }

    const sessionRows = sessions.map(session => {
        const date = new Date(session.completed_at);
        const dateStr = date.toLocaleDateString();
        const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const duration = Math.floor(session.duration_seconds / 60);
        const typeIcon = session.session_type === 'drill' ? '🎯' : '✍️';

        return `
            <tr>
                <td>${typeIcon} ${dateStr} ${timeStr}</td>
                <td>${session.wpm}</td>
                <td>${session.accuracy}%</td>
                <td>${duration}m</td>
                <td>${session.total_characters}</td>
            </tr>
        `;
    }).join('');

    return `
        <div class="card">
            <div class="table-responsive">
                <table class="sessions-table">
                    <thead>
                        <tr>
                            <th>Date & Time</th>
                            <th>WPM</th>
                            <th>Accuracy</th>
                            <th>Duration</th>
                            <th>Characters</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${sessionRows}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

function escapeHtml(text) {
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;',
        ' ': '␣'  // Show space character
    };
    return text.replace(/[&<>"' ]/g, m => map[m]);
}
