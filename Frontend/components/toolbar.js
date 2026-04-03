/**
 * Toolbar — Handles all toolbar button wiring.
 * Manages zoom, run, fix, beginner mode toggle.
 * Separated from editor core logic.
 */
import { appState } from './services/state.js';

/**
 * Initialize all toolbar interactions.
 * @param {object} deps — { editor, onRun, onFix, showToast }
 */
export function setupToolbar(deps) {
    const { editor, onRun, onFix, showToast } = deps;

    // ─── Zoom ────────────────────────────────────────
    const zoomInBtn = document.getElementById('zoom-in-btn');
    const zoomOutBtn = document.getElementById('zoom-out-btn');

    if (zoomInBtn) {
        zoomInBtn.addEventListener('click', () => {
            const size = Math.min(48, appState.get('editorFontSize') + 2);
            appState.set('editorFontSize', size);
            editor.updateOptions({ fontSize: size });
        });
    }

    if (zoomOutBtn) {
        zoomOutBtn.addEventListener('click', () => {
            const size = Math.max(8, appState.get('editorFontSize') - 2);
            appState.set('editorFontSize', size);
            editor.updateOptions({ fontSize: size });
        });
    }

    // ─── Run / Fix ───────────────────────────────────
    const runBtn = document.getElementById('run-code-btn');
    const fixBtn = document.getElementById('fix-code-btn');

    if (runBtn) runBtn.addEventListener('click', onRun);
    if (fixBtn) fixBtn.addEventListener('click', onFix);

    // ─── Beginner Mode ──────────────────────────────
    const beginnerBtn = document.getElementById('beginner-mode-btn');
    if (beginnerBtn) {
        beginnerBtn.addEventListener('click', () => {
            const isOn = appState.toggle('beginnerMode');
            beginnerBtn.classList.toggle('active', isOn);
            beginnerBtn.title = isOn ? 'Beginner Mode: ON' : 'Beginner Mode: OFF';
            showToast(isOn ? '🎓 Beginner Mode ON' : 'Beginner Mode OFF', isOn ? 'success' : 'dismissed');
        });
    }
}
