/**
 * Suggestions — Ghost text decorations, inline widget, accept/reject, toasts.
 * Manages the entire inline suggestion lifecycle.
 */

let ghostDecorations = [];
let pendingSuggestion = null;

/**
 * Show ghost text suggestion in the editor.
 * @param {object} editor — Monaco editor instance
 * @param {string} suggestedCode — AI-suggested code
 * @param {number} startLine — line to start the suggestion at
 */
export function showGhostSuggestion(editor, suggestedCode, startLine) {
    clearGhostText(editor);

    const lines = suggestedCode.split('\n');
    const decorations = lines.map((line, i) => ({
        range: new monaco.Range(startLine + i, 1, startLine + i, 1),
        options: {
            after: {
                content: '  // AI: ' + line.trim(),
                inlineClassName: 'ghost-suggestion-decoration'
            }
        }
    }));

    ghostDecorations = editor.deltaDecorations([], decorations);
    pendingSuggestion = { code: suggestedCode, startLine };

    showInlineWidget(editor, startLine);
}

/**
 * Clear all ghost text and inline widgets.
 * @param {object} editor — Monaco editor instance
 */
export function clearGhostText(editor) {
    ghostDecorations = editor.deltaDecorations(ghostDecorations, []);
    pendingSuggestion = null;
    removeInlineWidget();
}

/**
 * Accept the current pending suggestion.
 * @param {object} editor — Monaco editor instance
 */
export function acceptSuggestion(editor) {
    if (!pendingSuggestion) return;
    const { code, startLine } = pendingSuggestion;

    const lines = code.split('\n');
    const endLine = Math.min(startLine + lines.length - 1, editor.getModel().getLineCount());

    editor.executeEdits('ai-suggestion', [{
        range: new monaco.Range(startLine, 1, endLine, editor.getModel().getLineMaxColumn(endLine)),
        text: code,
        forceMoveMarkers: true
    }]);

    clearGhostText(editor);
    showToast('✓ Applied', 'success');
}

/**
 * Check if there's a pending suggestion.
 */
export function hasPending() {
    return pendingSuggestion !== null;
}

/**
 * Setup keyboard shortcuts for suggestions.
 * @param {object} editor — Monaco editor instance
 */
export function setupKeyboardShortcuts(editor) {
    document.addEventListener('keydown', (e) => {
        if (!pendingSuggestion) return;
        if (e.key === 'Enter' && e.ctrlKey) {
            e.preventDefault();
            acceptSuggestion(editor);
        }
        if (e.key === 'Escape') {
            clearGhostText(editor);
            showToast('Dismissed', 'dismissed');
        }
    });
}

// ─── Inline Widget ───────────────────────────────────────────────

function showInlineWidget(editor, lineNumber) {
    removeInlineWidget();

    const widget = document.createElement('div');
    widget.id = 'inline-suggest-widget';
    widget.className = 'inline-suggest-widget';
    widget.innerHTML = `
        <div class="inline-suggest-hint">
            <span>✨</span> Suggestion available
        </div>
        <div class="inline-suggest-actions">
            <button class="inline-suggest-dismiss" id="inline-dismiss">
                Dismiss <kbd>Esc</kbd>
            </button>
            <button class="inline-suggest-apply" id="inline-apply">
                Apply <kbd>Ctrl+↵</kbd>
            </button>
        </div>
    `;

    const editorDom = editor.getDomNode();
    if (editorDom) {
        editorDom.style.position = 'relative';
        editorDom.appendChild(widget);

        const pos = editor.getScrolledVisiblePosition({ lineNumber, column: 1 });
        if (pos) {
            widget.style.top = (pos.top + pos.height + 4) + 'px';
            widget.style.left = Math.min(pos.left + 40, editorDom.clientWidth - 300) + 'px';
        } else {
            widget.style.bottom = '12px';
            widget.style.right = '12px';
        }
    }

    document.getElementById('inline-apply')?.addEventListener('click', () => acceptSuggestion(editor));
    document.getElementById('inline-dismiss')?.addEventListener('click', () => {
        clearGhostText(editor);
        showToast('Dismissed', 'dismissed');
    });
}

function removeInlineWidget() {
    document.getElementById('inline-suggest-widget')?.remove();
}

// ─── Toast Notification ──────────────────────────────────────────

let toastTimeout = null;

/**
 * Show a transient toast notification.
 * @param {string} message — text to display
 * @param {string} type — 'success' | 'dismissed'
 */
export function showToast(message, type = 'success') {
    const toast = document.getElementById('ai-toast');
    if (!toast) return;

    if (toastTimeout) clearTimeout(toastTimeout);

    toast.textContent = message;
    toast.className = `ai-toast ${type}`;

    toastTimeout = setTimeout(() => {
        toast.classList.add('fading');
        setTimeout(() => {
            toast.className = 'ai-toast hidden';
            toastTimeout = null;
        }, 300);
    }, 1500);
}
