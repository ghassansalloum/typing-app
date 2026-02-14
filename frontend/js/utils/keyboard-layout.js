/**
 * Keyboard Layout Definition
 * Standard QWERTY layout with finger positions
 */

export const KEYBOARD_LAYOUT = [
    // Row 1 - Numbers
    [
        { key: '`', display: '`', finger: 'left-pinky' },
        { key: '1', display: '1', finger: 'left-pinky' },
        { key: '2', display: '2', finger: 'left-ring' },
        { key: '3', display: '3', finger: 'left-middle' },
        { key: '4', display: '4', finger: 'left-index' },
        { key: '5', display: '5', finger: 'left-index' },
        { key: '6', display: '6', finger: 'right-index' },
        { key: '7', display: '7', finger: 'right-index' },
        { key: '8', display: '8', finger: 'right-middle' },
        { key: '9', display: '9', finger: 'right-ring' },
        { key: '0', display: '0', finger: 'right-pinky' },
        { key: '-', display: '-', finger: 'right-pinky' },
        { key: '=', display: '=', finger: 'right-pinky' },
        { key: 'Backspace', display: '⌫', className: 'key-backspace', finger: 'right-pinky' },
    ],
    // Row 2 - QWERTY
    [
        { key: 'Tab', display: 'Tab', className: 'key-tab', finger: 'left-pinky' },
        { key: 'q', display: 'Q', finger: 'left-pinky' },
        { key: 'w', display: 'W', finger: 'left-ring' },
        { key: 'e', display: 'E', finger: 'left-middle' },
        { key: 'r', display: 'R', finger: 'left-index' },
        { key: 't', display: 'T', finger: 'left-index' },
        { key: 'y', display: 'Y', finger: 'right-index' },
        { key: 'u', display: 'U', finger: 'right-index' },
        { key: 'i', display: 'I', finger: 'right-middle' },
        { key: 'o', display: 'O', finger: 'right-ring' },
        { key: 'p', display: 'P', finger: 'right-pinky' },
        { key: '[', display: '[', finger: 'right-pinky' },
        { key: ']', display: ']', finger: 'right-pinky' },
        { key: '\\', display: '\\', finger: 'right-pinky' },
    ],
    // Row 3 - ASDF (Home Row)
    [
        { key: 'CapsLock', display: 'Caps', className: 'key-caps', finger: 'left-pinky' },
        { key: 'a', display: 'A', className: 'home-row', finger: 'left-pinky' },
        { key: 's', display: 'S', className: 'home-row', finger: 'left-ring' },
        { key: 'd', display: 'D', className: 'home-row', finger: 'left-middle' },
        { key: 'f', display: 'F', className: 'home-row', finger: 'left-index' },
        { key: 'g', display: 'G', finger: 'left-index' },
        { key: 'h', display: 'H', finger: 'right-index' },
        { key: 'j', display: 'J', className: 'home-row', finger: 'right-index' },
        { key: 'k', display: 'K', className: 'home-row', finger: 'right-middle' },
        { key: 'l', display: 'L', className: 'home-row', finger: 'right-ring' },
        { key: ';', display: ';', className: 'home-row', finger: 'right-pinky' },
        { key: '\'', display: '\'', finger: 'right-pinky' },
        { key: 'Enter', display: '⏎', className: 'key-enter', finger: 'right-pinky' },
    ],
    // Row 4 - ZXCV
    [
        { key: 'Shift', display: 'Shift', className: 'key-shift', finger: 'left-pinky' },
        { key: 'z', display: 'Z', finger: 'left-pinky' },
        { key: 'x', display: 'X', finger: 'left-ring' },
        { key: 'c', display: 'C', finger: 'left-middle' },
        { key: 'v', display: 'V', finger: 'left-index' },
        { key: 'b', display: 'B', finger: 'left-index' },
        { key: 'n', display: 'N', finger: 'right-index' },
        { key: 'm', display: 'M', finger: 'right-index' },
        { key: ',', display: ',', finger: 'right-middle' },
        { key: '.', display: '.', finger: 'right-ring' },
        { key: '/', display: '/', finger: 'right-pinky' },
        { key: 'Shift', display: 'Shift', className: 'key-shift', finger: 'right-pinky' },
    ],
    // Row 5 - Space bar
    [
        { key: 'Control', display: 'Ctrl', className: 'key-ctrl', finger: 'left-pinky' },
        { key: 'Alt', display: 'Alt', className: 'key-alt', finger: 'left-index' },
        { key: ' ', display: 'Space', className: 'key-space', finger: 'both-thumbs' },
        { key: 'Alt', display: 'Alt', className: 'key-alt', finger: 'right-index' },
        { key: 'Control', display: 'Ctrl', className: 'key-ctrl', finger: 'right-pinky' },
    ],
];

/**
 * Get finger assignment for a key
 */
export function getFingerForKey(key) {
    for (const row of KEYBOARD_LAYOUT) {
        const keyData = row.find(k => k.key === key || k.key === key.toLowerCase());
        if (keyData) {
            return keyData.finger;
        }
    }
    return null;
}

/**
 * Check if key is on home row
 */
export function isHomeRowKey(key) {
    const homeRowKeys = ['a', 's', 'd', 'f', 'j', 'k', 'l', ';'];
    return homeRowKeys.includes(key.toLowerCase());
}
