/**
 * Achievement Popup Component
 * Displays achievement unlock notifications with animations
 */

class AchievementPopup {
    constructor() {
        this.popup = document.getElementById('achievement-popup');
        this.queue = [];
        this.isShowing = false;
    }

    /**
     * Show achievement unlock notification
     * @param {Object} achievement - Achievement data {code, name, description, icon, xp_reward}
     */
    show(achievement) {
        this.queue.push(achievement);
        if (!this.isShowing) {
            this.showNext();
        }
    }

    /**
     * Show multiple achievements in sequence
     * @param {Array} achievements - Array of achievement objects
     */
    showMultiple(achievements) {
        achievements.forEach(ach => this.queue.push(ach));
        if (!this.isShowing) {
            this.showNext();
        }
    }

    /**
     * Show next achievement in queue
     */
    async showNext() {
        if (this.queue.length === 0) {
            this.isShowing = false;
            return;
        }

        this.isShowing = true;
        const achievement = this.queue.shift();

        // Update popup content
        const iconEl = this.popup.querySelector('.achievement-icon');
        const nameEl = this.popup.querySelector('.achievement-name');
        const descEl = this.popup.querySelector('.achievement-description');
        const xpEl = this.popup.querySelector('.achievement-xp');

        iconEl.textContent = achievement.icon;
        nameEl.textContent = achievement.name;
        descEl.textContent = achievement.description;
        xpEl.textContent = `+${achievement.xp_reward} XP`;

        // Show popup with animation
        this.popup.classList.remove('hidden');
        this.popup.classList.add('show');

        // Add confetti effect
        this.createConfetti();

        // Play sound (if available)
        this.playSound();

        // Auto-hide after 4 seconds
        await this.delay(4000);
        this.hide();

        // Show next achievement after a brief pause
        await this.delay(500);
        this.showNext();
    }

    /**
     * Hide the popup
     */
    hide() {
        this.popup.classList.remove('show');
        setTimeout(() => {
            this.popup.classList.add('hidden');
        }, 300);
    }

    /**
     * Create confetti animation
     */
    createConfetti() {
        const colors = ['#FFD700', '#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A', '#98D8C8'];
        const confettiContainer = document.createElement('div');
        confettiContainer.className = 'confetti-container';
        document.body.appendChild(confettiContainer);

        // Create 50 confetti pieces
        for (let i = 0; i < 50; i++) {
            const confetti = document.createElement('div');
            confetti.className = 'confetti';
            confetti.style.left = Math.random() * 100 + '%';
            confetti.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
            confetti.style.animationDelay = Math.random() * 0.5 + 's';
            confetti.style.animationDuration = (Math.random() * 2 + 2) + 's';
            confettiContainer.appendChild(confetti);
        }

        // Remove confetti after animation
        setTimeout(() => {
            confettiContainer.remove();
        }, 4000);
    }

    /**
     * Play achievement sound (placeholder)
     */
    playSound() {
        // TODO: Add sound effect
        // const audio = new Audio('/assets/sounds/achievement.mp3');
        // audio.play().catch(() => {});
    }

    /**
     * Utility delay function
     */
    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

// Create singleton instance
const achievementPopup = new AchievementPopup();

export default achievementPopup;
