/**
 * Simple SPA Router
 * Handles client-side routing with hash-based navigation
 */

import { state } from './state.js';

class Router {
    constructor() {
        this.routes = new Map();
        this.currentRoute = null;
        this.defaultRoute = 'home';

        // Listen for hash changes
        window.addEventListener('hashchange', () => this.handleRoute());
        window.addEventListener('load', () => this.handleRoute());
    }

    /**
     * Register a route
     */
    register(path, handler) {
        this.routes.set(path, handler);
    }

    /**
     * Navigate to a route
     */
    navigate(path) {
        window.location.hash = path;
    }

    /**
     * Handle route change
     */
    async handleRoute() {
        // Get path from hash (e.g., #/home -> home)
        const hash = window.location.hash.slice(1) || '/';
        const path = hash.replace(/^\//, '') || this.defaultRoute;

        // Update nav links
        this.updateNavLinks(path);

        // Get route handler
        const handler = this.routes.get(path);

        if (handler) {
            this.currentRoute = path;
            state.setCurrentView(path);

            try {
                // Clear main content
                const mainContent = document.getElementById('main-content');
                if (mainContent) {
                    mainContent.innerHTML = '<div class="loading-spinner"><div class="spinner"></div></div>';
                }

                // Execute route handler
                await handler();
            } catch (error) {
                console.error(`Error handling route: ${path}`, error);
                this.showError(error.message);
            }
        } else {
            console.warn(`No handler found for route: ${path}`);
            this.navigate(this.defaultRoute);
        }
    }

    /**
     * Update active nav link
     */
    updateNavLinks(currentPath) {
        const navLinks = document.querySelectorAll('.nav-link');
        navLinks.forEach(link => {
            const route = link.dataset.route;
            if (route === currentPath) {
                link.classList.add('active');
            } else {
                link.classList.remove('active');
            }
        });
    }

    /**
     * Show error in main content
     */
    showError(message) {
        const mainContent = document.getElementById('main-content');
        if (mainContent) {
            mainContent.innerHTML = `
                <div class="card text-center">
                    <div class="card-title" style="color: var(--error-color);">⚠️ Error</div>
                    <p>${message}</p>
                    <button class="btn btn-primary mt-md" onclick="location.hash = '/home'">
                        Go Home
                    </button>
                </div>
            `;
        }
    }

    /**
     * Get current route
     */
    getCurrentRoute() {
        return this.currentRoute;
    }
}

// Export singleton instance
export const router = new Router();
