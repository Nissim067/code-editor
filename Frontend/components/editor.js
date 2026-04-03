/**
 * CodeEditor — Slim orchestrator that initializes Monaco and delegates
 * to focused modules: toolbar, analysis, suggestions.
 * 
 * No business logic lives here — only wiring and editor-specific operations.
 */
import { runPythonCode, sendToAI } from './services/api.js';
import { appState } from './services/state.js';
import { buildGeneratePrompt, buildFixPrompt } from './services/prompts.js';
import { setupToolbar } from './toolbar.js';
import { setupAIWatch, setupAutoAnalysis } from './analysis.js';
import { clearGhostText, setupKeyboardShortcuts, showToast, showGhostSuggestion } from './suggestions.js';

class CodeEditor {
    constructor(containerId) {
        this.containerId = containerId;
        this.editor = null;
        this.init();
    }

    init() {
        this.editor = monaco.editor.create(document.getElementById(this.containerId), {
            value: "# Write some python and hit Run!\nprint('Hello World')",
            language: 'python',
            theme: 'vs-dark',
            fontSize: appState.get('editorFontSize'),
        });

        // Expose editor globally for cross-module access (chat, context actions)
        window.editor = this.editor;

        // Wire up all modules
        setupToolbar({
            editor: this.editor,
            onRun: () => this.runCode(),
            onFix: () => this.triggerAIEdit('Fix', 'Fix errors in this code and return corrected version.'),
            showToast,
        });

        this.setupGenerateBar();
        this.setupTerminal();
        this.setupContextActions();

        setupAIWatch(this.editor);
        setupAutoAnalysis(this.editor, () => clearGhostText(this.editor));
        setupKeyboardShortcuts(this.editor);
    }

    // ─── Generate Bar ────────────────────────────────────────────────

    setupGenerateBar() {
        const generateInput = document.getElementById('generate-input');
        if (!generateInput) return;

        generateInput.addEventListener('keypress', async (e) => {
            if (e.key !== 'Enter') return;

            const promptVal = generateInput.value.trim();
            if (!promptVal) return;

            generateInput.disabled = true;
            const originalPlaceholder = generateInput.placeholder;
            generateInput.placeholder = '⚙️ Generating code...';
            generateInput.value = '';

            try {
                const modelSelector = document.getElementById('model-selector');
                const selectedModel = modelSelector ? modelSelector.value : 'codellama';
                const prompt = buildGeneratePrompt(promptVal, this.editor.getValue());
                const res = await sendToAI(prompt, [], selectedModel, null);
                const newCode = this.cleanAICode(res.response);

                this.editor.executeEdits('ai-gen', [{
                    range: this.editor.getModel().getFullModelRange(),
                    text: newCode,
                    forceMoveMarkers: true,
                }]);
            } catch (err) {
                showToast('Generation failed', 'dismissed');
                console.error('[Generate]', err);
            } finally {
                generateInput.disabled = false;
                generateInput.placeholder = originalPlaceholder;
                generateInput.focus();
            }
        });
    }

    // ─── Terminal ─────────────────────────────────────────────────────

    setupTerminal() {
        const terminalOverlay = document.getElementById('terminal-overlay');
        const closeTerminal = document.getElementById('close-terminal');
        if (closeTerminal && terminalOverlay) {
            closeTerminal.addEventListener('click', () => terminalOverlay.classList.add('terminal-hidden'));
        }
    }

    // ─── Context Menu Actions ────────────────────────────────────────

    setupContextActions() {
        this.editor.addAction({
            id: 'ai-explain-code',
            label: '✨ Explain Code (AI)',
            contextMenuGroupId: 'navigation',
            contextMenuOrder: 1.5,
            run: () => {
                if (window.triggerExplainCode) window.triggerExplainCode();
                else showToast('Explain Code not loaded yet', 'dismissed');
            },
        });

        this.editor.addAction({
            id: 'ai-fix-code',
            label: '🔧 Fix Code (AI)',
            contextMenuGroupId: 'navigation',
            contextMenuOrder: 1.6,
            run: () => this.triggerAIEdit('Fix', 'Fix errors in this code and return corrected version.'),
        });

        this.editor.addAction({
            id: 'ai-optimize-code',
            label: '⚡ Optimize Code (AI)',
            contextMenuGroupId: 'navigation',
            contextMenuOrder: 1.7,
            run: () => this.triggerAIEdit('Optimize', 'Optimize this code for better performance and readability and return the optimized version.'),
        });
    }

    // ─── AI Edit Actions ─────────────────────────────────────────────

    async triggerAIEdit(actionName, promptInstruction) {
        const selection = this.editor.getSelection();
        const selectedCode = this.editor.getModel().getValueInRange(selection);

        if (!selectedCode.trim()) {
            showToast(`Select code to ${actionName.toLowerCase()}`, 'dismissed');
            return;
        }

        const fixBtn = document.getElementById('fix-code-btn');
        const originalHTML = fixBtn ? fixBtn.innerHTML : '';

        if (fixBtn) {
            fixBtn.innerHTML = '<span class="loading-animation" style="padding:0;color:inherit;"><span class="dot"></span><span class="dot"></span><span class="dot"></span></span>';
            fixBtn.disabled = true;
        }

        try {
            const modelSelector = document.getElementById('model-selector');
            const selectedModel = modelSelector ? modelSelector.value : 'codellama';
            const prompt = buildFixPrompt(promptInstruction, selectedCode);
            const res = await sendToAI(prompt, [], selectedModel, null);
            const finalCode = this.cleanAICode(res.response);

            // Show as ghost suggestion so user can review before accepting
            const startLine = selection.startLineNumber;
            showGhostSuggestion(this.editor, finalCode, startLine);

            showToast(`✨ ${actionName} ready — Ctrl+Enter to apply`, 'success');
        } catch (e) {
            showToast(`${actionName} failed: ${e.message}`, 'dismissed');
            console.error(`[${actionName}]`, e);
        } finally {
            if (fixBtn) { fixBtn.innerHTML = originalHTML; fixBtn.disabled = false; }
        }
    }

    // ─── Code Execution ──────────────────────────────────────────────

    async runCode() {
        const code = this.editor.getValue();
        if (!code.trim()) return;

        const runBtn = document.getElementById('run-code-btn');
        const terminalOverlay = document.getElementById('terminal-overlay');
        const terminalOutput = document.getElementById('terminal-output');
        const stdinInput = document.getElementById('stdin-input');
        const stdinVal = stdinInput ? stdinInput.value : '';

        terminalOverlay.classList.remove('terminal-hidden');
        terminalOutput.innerHTML = '<span style="color: #8b929e">Executing on Local Python Backend...</span>';

        runBtn.disabled = true;
        try {
            const result = await runPythonCode(code, stdinVal);
            terminalOutput.innerHTML = '';

            if (result.stdout) {
                terminalOutput.appendChild(document.createTextNode(result.stdout));
            }
            if (result.stderr) {
                const errSpan = document.createElement('span');
                errSpan.className = 'term-error';
                errSpan.textContent = result.stderr;
                terminalOutput.appendChild(errSpan);
            }
            if (!result.stdout && !result.stderr) {
                const noOutput = document.createElement('span');
                noOutput.style.color = '#8b929e';
                noOutput.textContent = `Program exited with no output (Exit Code ${result.exit_code})`;
                terminalOutput.appendChild(noOutput);
            }
        } catch (e) {
            const errSpan = document.createElement('span');
            errSpan.className = 'term-error';
            errSpan.textContent = `Failed to run code: ${e.message}`;
            terminalOutput.innerHTML = '';
            terminalOutput.appendChild(errSpan);
        } finally {
            runBtn.disabled = false;
        }
    }

    // ─── Utilities ───────────────────────────────────────────────────

    cleanAICode(code) {
        // Try to extract content between markdown fences (handles prose around fences)
        const fenceMatch = code.match(/```[a-z]*\s*\n([\s\S]*?)```/i);
        if (fenceMatch) {
            return fenceMatch[1].trim();
        }
        // Fallback: strip tags and any remaining fences
        return code
            .replace(/\[PYTHON\]/gi, '')
            .replace(/\[\/PYTHON\]/gi, '')
            .replace(/```[a-z]*/gi, '')
            .replace(/```/g, '')
            .trim();
    }
}

export function initEditor() {
    new CodeEditor('editor');
}
