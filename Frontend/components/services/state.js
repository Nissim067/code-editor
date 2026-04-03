/**
 * AppState — Centralized application state manager.
 * Single source of truth for all shared state across modules.
 * Emits events when state changes so modules can react.
 */
class AppState {
    constructor() {
        this._state = {
            beginnerMode: false,
            aiWatchEnabled: true,
            editorFontSize: 14,
        };
        this._listeners = new Map();
    }

    get(key) {
        return this._state[key];
    }

    set(key, value) {
        const old = this._state[key];
        if (old === value) return;
        this._state[key] = value;
        this._emit(key, value, old);
    }

    toggle(key) {
        this.set(key, !this._state[key]);
        return this._state[key];
    }

    /**
     * Subscribe to state changes.
     * @param {string} key — state key to watch
     * @param {function} callback — (newValue, oldValue) => void
     * @returns {function} unsubscribe
     */
    on(key, callback) {
        if (!this._listeners.has(key)) this._listeners.set(key, new Set());
        this._listeners.get(key).add(callback);
        return () => this._listeners.get(key)?.delete(callback);
    }

    _emit(key, newVal, oldVal) {
        this._listeners.get(key)?.forEach(cb => {
            try { cb(newVal, oldVal); }
            catch (e) { console.error(`[AppState] listener error for "${key}":`, e); }
        });
    }
}

// Singleton
export const appState = new AppState();
