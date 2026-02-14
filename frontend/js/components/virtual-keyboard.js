/**
 * Virtual Keyboard Component
 * Visual keyboard with finger placement and key highlighting
 */

import { KEYBOARD_LAYOUT } from '../utils/keyboard-layout.js';

export class VirtualKeyboard {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        this.keyElements = new Map();
    }

    /**
     * Render the virtual keyboard
     */
    render() {
        if (!this.container) return;

        const rows = KEYBOARD_LAYOUT.map((row, rowIndex) => {
            const keys = row.map(keyData => {
                const { key, display, className, finger } = keyData;
                const keyClass = `key ${className || ''} ${finger ? `finger-${finger}` : ''}`;

                return `<div class="key ${keyClass}" data-key="${key}">${display || key}</div>`;
            }).join('');

            return `<div class="keyboard-row">${keys}</div>`;
        }).join('');

        this.container.innerHTML = `
            <div class="virtual-keyboard">
                ${rows}
            </div>
        `;

        // Store references to key elements
        this.container.querySelectorAll('.key').forEach(keyEl => {
            const key = keyEl.dataset.key;
            this.keyElements.set(key, keyEl);
        });
    }

    /**
     * Highlight a key
     */
    highlightKey(key, isCorrect) {
        const keyEl = this.keyElements.get(key);
        if (keyEl) {
            // Remove existing state classes
            keyEl.classList.remove('active', 'correct', 'incorrect');

            // Add new state
            if (isCorrect === true) {
                keyEl.classList.add('correct');
                setTimeout(() => keyEl.classList.remove('correct'), 200);
            } else if (isCorrect === false) {
                keyEl.classList.add('incorrect');
                setTimeout(() => keyEl.classList.remove('incorrect'), 300);
            } else {
                keyEl.classList.add('active');
            }
        }
    }

    /**
     * Clear all highlighting
     */
    clearHighlight() {
        this.keyElements.forEach(keyEl => {
            keyEl.classList.remove('active', 'correct', 'incorrect');
        });
    }

    /**
     * Highlight the next expected key
     */
    highlightExpectedKey(key) {
        // Clear previous highlights
        this.clearHighlight();

        // Highlight the expected key
        const keyEl = this.keyElements.get(key);
        if (keyEl) {
            keyEl.classList.add('active');
        }
    }

    /**
     * Remove highlighting from a key
     */
    unhighlightKey(key) {
        const keyEl = this.keyElements.get(key);
        if (keyEl) {
            keyEl.classList.remove('active', 'correct', 'incorrect');
        }
    }
}
