/**
 * Global State Management
 * Simple reactive state management for the app
 */

class AppState {
    constructor() {
        this.state = {
            currentProfile: null,
            currentSession: null,
            profiles: [],
            isTyping: false,
            currentView: 'home',
        };

        this.listeners = new Map();
        this.loadFromStorage();
    }

    /**
     * Get current state
     */
    getState() {
        return { ...this.state };
    }

    /**
     * Update state and notify listeners
     */
    setState(updates) {
        const oldState = { ...this.state };
        this.state = { ...this.state, ...updates };

        // Notify listeners of changed keys
        Object.keys(updates).forEach(key => {
            if (this.listeners.has(key)) {
                this.listeners.get(key).forEach(callback => {
                    callback(this.state[key], oldState[key]);
                });
            }
        });

        // Save to localStorage
        this.saveToStorage();
    }

    /**
     * Subscribe to state changes
     */
    subscribe(key, callback) {
        if (!this.listeners.has(key)) {
            this.listeners.set(key, []);
        }
        this.listeners.get(key).push(callback);

        // Return unsubscribe function
        return () => {
            const callbacks = this.listeners.get(key);
            const index = callbacks.indexOf(callback);
            if (index > -1) {
                callbacks.splice(index, 1);
            }
        };
    }

    /**
     * Set current profile
     */
    setCurrentProfile(profile) {
        this.setState({ currentProfile: profile });
    }

    /**
     * Get current profile
     */
    getCurrentProfile() {
        return this.state.currentProfile;
    }

    /**
     * Set current session
     */
    setCurrentSession(session) {
        this.setState({ currentSession: session });
    }

    /**
     * Get current session
     */
    getCurrentSession() {
        return this.state.currentSession;
    }

    /**
     * Set profiles list
     */
    setProfiles(profiles) {
        this.setState({ profiles });
    }

    /**
     * Get profiles list
     */
    getProfiles() {
        return this.state.profiles;
    }

    /**
     * Set typing state
     */
    setIsTyping(isTyping) {
        this.setState({ isTyping });
    }

    /**
     * Get typing state
     */
    getIsTyping() {
        return this.state.isTyping;
    }

    /**
     * Set current view
     */
    setCurrentView(view) {
        this.setState({ currentView: view });
    }

    /**
     * Get current view
     */
    getCurrentView() {
        return this.state.currentView;
    }

    /**
     * Save state to localStorage
     */
    saveToStorage() {
        try {
            localStorage.setItem('typingAppState', JSON.stringify({
                currentProfile: this.state.currentProfile,
            }));
        } catch (error) {
            console.error('Failed to save state to localStorage', error);
        }
    }

    /**
     * Load state from localStorage
     */
    loadFromStorage() {
        try {
            const saved = localStorage.getItem('typingAppState');
            if (saved) {
                const parsed = JSON.parse(saved);
                this.state.currentProfile = parsed.currentProfile;
            }
        } catch (error) {
            console.error('Failed to load state from localStorage', error);
        }
    }

    /**
     * Clear all state
     */
    clear() {
        this.state = {
            currentProfile: null,
            currentSession: null,
            profiles: [],
            isTyping: false,
            currentView: 'home',
        };
        localStorage.removeItem('typingAppState');
    }
}

// Export singleton instance
export const state = new AppState();
