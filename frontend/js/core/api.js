/**
 * API Client for Typing Practice App
 * Handles all HTTP requests to the backend
 */

const API_BASE_URL = 'http://127.0.0.1:8000';

class APIClient {
    constructor(baseURL = API_BASE_URL) {
        this.baseURL = baseURL;
    }

    /**
     * Generic fetch wrapper with error handling
     */
    async request(endpoint, options = {}) {
        const url = `${this.baseURL}${endpoint}`;
        const config = {
            headers: {
                'Content-Type': 'application/json',
                ...options.headers,
            },
            ...options,
        };

        try {
            const response = await fetch(url, config);

            if (!response.ok) {
                const error = await response.json().catch(() => ({}));
                throw new Error(error.detail || `HTTP ${response.status}: ${response.statusText}`);
            }

            // Handle 204 No Content
            if (response.status === 204) {
                return null;
            }

            return await response.json();
        } catch (error) {
            console.error(`API request failed: ${endpoint}`, error);
            throw error;
        }
    }

    // ==================== Profile Endpoints ====================

    async getProfiles() {
        return this.request('/api/profiles');
    }

    async createProfile(name) {
        return this.request('/api/profiles', {
            method: 'POST',
            body: JSON.stringify({ name }),
        });
    }

    async getProfile(profileId) {
        return this.request(`/api/profiles/${profileId}`);
    }

    async getProfileStats(profileId) {
        return this.request(`/api/profiles/${profileId}/stats`);
    }

    async deleteProfile(profileId) {
        return this.request(`/api/profiles/${profileId}`, {
            method: 'DELETE',
        });
    }

    // ==================== Session Endpoints ====================

    async startSession(profileId, sessionType = 'free_practice') {
        return this.request('/api/sessions/start', {
            method: 'POST',
            body: JSON.stringify({
                profile_id: profileId,
                session_type: sessionType,
            }),
        });
    }

    async updateSession(sessionId, data) {
        return this.request(`/api/sessions/${sessionId}/update`, {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    }

    async completeSession(sessionId, data) {
        return this.request(`/api/sessions/${sessionId}/complete`, {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    // ==================== Content Endpoints ====================

    async getRandomContent(difficulty = null) {
        const params = difficulty ? `?difficulty=${difficulty}` : '';
        return this.request(`/api/content/random${params}`);
    }

    async generateDrill(profileId, length = 200) {
        return this.request('/api/content/generate-drill', {
            method: 'POST',
            body: JSON.stringify({
                profile_id: profileId,
                length,
            }),
        });
    }

    // ==================== Analytics Endpoints ====================

    async getOverview(profileId) {
        return this.request(`/api/analytics/overview?profile_id=${profileId}`);
    }

    async getProgress(profileId, days = 30) {
        return this.request(`/api/analytics/progress?profile_id=${profileId}&days=${days}`);
    }

    async getErrorPatterns(profileId) {
        return this.request(`/api/analytics/error-patterns?profile_id=${profileId}`);
    }

    async getRecentSessions(profileId, limit = 10) {
        return this.request(`/api/analytics/recent-sessions?profile_id=${profileId}&limit=${limit}`);
    }

    // ==================== Achievement Endpoints ====================

    async getAchievements() {
        return this.request('/api/achievements');
    }

    async getUnlockedAchievements(profileId) {
        return this.request(`/api/achievements/unlocked?profile_id=${profileId}`);
    }

    async checkAchievements(profileId) {
        return this.request('/api/achievements/check', {
            method: 'POST',
            body: JSON.stringify({ profile_id: profileId }),
        });
    }

    // ==================== Backup Endpoints ====================

    async createBackup() {
        return this.request('/api/backup/create', {
            method: 'POST',
        });
    }

    async listBackups() {
        return this.request('/api/backup/list');
    }

    async exportProfile(profileId) {
        return this.request('/api/backup/export/profile', {
            method: 'POST',
            body: JSON.stringify({ profile_id: profileId }),
        });
    }

    async downloadProfileExport(profileId) {
        // Special handling for file download
        const url = `${this.baseURL}/api/backup/export/profile/${profileId}/download`;
        window.open(url, '_blank');
    }

    async getBackupStats() {
        return this.request('/api/backup/stats');
    }
}

// Export singleton instance
export const api = new APIClient();
