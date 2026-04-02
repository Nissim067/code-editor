import { runPythonCode, sendToAI } from './services/api.js';

class CodeEditor {
    constructor(containerId) {
        this.containerId = containerId;
        this.editor = null;
        this.currentFontSize = 14;
        this.init();
    }

    init() {
        this.editor = monaco.editor.create(document.getElementById(this.containerId), {
            value: "# Write some python and hit Run!\nprint('Hello World')",
            language: "python",
            theme: "vs-dark",
            fontSize: this.currentFontSize
        });

        window.editor = this.editor; // Keep for global access by chat

        this.setupToolbar();
        this.setupGenerateBar();
        this.setupTerminal();
        this.setupContextActions();
    }

    setupToolbar() {
        const runBtn = document.getElementById('run-code-btn');
        const zoomInBtn = document.getElementById('zoom-in-btn');
        const zoomOutBtn = document.getElementById('zoom-out-btn');
        const fixBtn = document.getElementById('fix-code-btn');

        if (runBtn) {
            runBtn.addEventListener('click', () => this.runCode());
        }

        if (zoomInBtn) {
            zoomInBtn.addEventListener('click', () => {
                this.currentFontSize += 2;
                this.editor.updateOptions({ fontSize: this.currentFontSize });
            });
        }

        if (zoomOutBtn) {
            zoomOutBtn.addEventListener('click', () => {
                this.currentFontSize = Math.max(8, this.currentFontSize - 2);
                this.editor.updateOptions({ fontSize: this.currentFontSize });
            });
        }

        if (fixBtn) {
            fixBtn.addEventListener('click', () => this.triggerAIEdit("Fix", "Fix errors in this code and return corrected version."));
        }
    }

    setupGenerateBar() {
        const generateInput = document.getElementById('generate-input');
        if (!generateInput) return;

        generateInput.addEventListener('keypress', async (e) => {
            if (e.key === 'Enter') {
                const promptVal = generateInput.value.trim();
                if (!promptVal) return;
                
                generateInput.disabled = true;
                const originalPlaceholder = generateInput.placeholder;
                generateInput.placeholder = "⚙️ Generating code...";
                generateInput.value = "";
                
                try {
                    const modelSelector = document.getElementById('model-selector');
                    const selectedModel = modelSelector ? modelSelector.value : 'codellama';
                    
                    const codeContext = this.editor.getValue();
                    let prompt = `Generate code for this requirement: ${promptVal}.\nReturn ONLY the raw code without any markdown formatting, explanation, or code blocks. Just the code.\n`;
                    if (codeContext.trim()) {
                        prompt += `\nCurrent code in editor (incorporate and modify as needed):\n${codeContext}`;
                    }
                    
                    const res = await sendToAI(prompt, [], selectedModel, null);
                    
                    let newCode = this.cleanAICode(res.response);
                    
                    this.editor.executeEdits("ai-gen", [{
                        range: this.editor.getModel().getFullModelRange(),
                        text: newCode,
                        forceMoveMarkers: true
                    }]);
                } catch (err) {
                    alert("Error communicating with AI: " + err.message);
                } finally {
                    generateInput.disabled = false;
                    generateInput.placeholder = originalPlaceholder;
                    generateInput.focus();
                }
            }
        });
    }

    setupTerminal() {
        const terminalOverlay = document.getElementById('terminal-overlay');
        const closeTerminal = document.getElementById('close-terminal');

        if (closeTerminal && terminalOverlay) {
            closeTerminal.addEventListener('click', () => {
                terminalOverlay.classList.add('terminal-hidden');
            });
        }
    }

    setupContextActions() {
        this.editor.addAction({
            id: 'ai-explain-code',
            label: '✨ Explain Code (AI)',
            contextMenuGroupId: 'navigation',
            contextMenuOrder: 1.5,
            run: () => {
                if (window.triggerExplainCode) {
                    window.triggerExplainCode();
                } else {
                    alert("Explain Code logic not loaded yet.");
                }
            }
        });

        this.editor.addAction({
            id: 'ai-fix-code',
            label: '🔧 Fix Code (AI)',
            contextMenuGroupId: 'navigation',
            contextMenuOrder: 1.6,
            run: () => this.triggerAIEdit("Fix", "Fix errors in this code and return corrected version.")
        });
        
        this.editor.addAction({
            id: 'ai-optimize-code',
            label: '⚡ Optimize Code (AI)',
            contextMenuGroupId: 'navigation',
            contextMenuOrder: 1.7,
            run: () => this.triggerAIEdit("Optimize", "Optimize this code for better performance and readability and return the optimized version.")
        });
    }

    async triggerAIEdit(actionName, promptInstruction) {
        const selection = this.editor.getSelection();
        const selectedCode = this.editor.getModel().getValueInRange(selection);
        
        if (!selectedCode.trim()) {
            alert(`Please select some code in the editor to ${actionName.toLowerCase()}.`);
            return;
        }
        
        const fixBtn = document.getElementById('fix-code-btn');
        const originalHTML = fixBtn ? fixBtn.innerHTML : "Wait";
        
        if (fixBtn) {
            fixBtn.innerHTML = '<span class="loading-animation" style="padding:0;color:inherit;"><span class="dot"></span><span class="dot"></span><span class="dot"></span></span>';
            fixBtn.disabled = true;
        }
        
        try {
            const modelSelector = document.getElementById('model-selector');
            const selectedModel = modelSelector ? modelSelector.value : 'codellama';
            
            const prompt = `${promptInstruction} Return ONLY the raw corrected python code without any markdown formatting, explanation, or code blocks (\` \`\`\` \`). Just the code:\n\n${selectedCode}`;
            
            const res = await sendToAI(prompt, [], selectedModel, null);
            let finalCode = this.cleanAICode(res.response);
            
            this.editor.executeEdits(`ai-${actionName.toLowerCase()}`, [{
                range: selection,
                text: finalCode,
                forceMoveMarkers: true
            }]);
        } catch (e) {
            alert(`Error ${actionName.toLowerCase()} code: ` + e.message);
        } finally {
            if (fixBtn) {
                fixBtn.innerHTML = originalHTML;
                fixBtn.disabled = false;
            }
        }
    }

    cleanAICode(code) {
        return code
            .replace(/\[PYTHON\]/gi, '')
            .replace(/\[\/PYTHON\]/gi, '')
            .replace(/^```[a-z]*\n?/i, '')
            .replace(/\n?```$/i, '')
            .trim();
    }

    async runCode() {
        const code = this.editor.getValue();
        if (!code.trim()) return;

        const runBtn = document.getElementById('run-code-btn');
        const terminalOverlay = document.getElementById('terminal-overlay');
        const terminalOutput = document.getElementById('terminal-output');
        const stdinInput = document.getElementById('stdin-input');
        const stdinVal = stdinInput ? stdinInput.value : "";

        terminalOverlay.classList.remove('terminal-hidden');
        terminalOutput.innerHTML = '<span style="color: #8b929e">Executing on Local Python Backend...</span>';
        
        runBtn.disabled = true;
        try {
            const result = await runPythonCode(code, stdinVal);
            
            terminalOutput.innerHTML = '';
            if (result.stdout) {
                const outText = document.createTextNode(result.stdout);
                terminalOutput.appendChild(outText);
            }
            if (result.stderr) {
                const errSpan = document.createElement('span');
                errSpan.className = 'term-error';
                errSpan.textContent = result.stderr;
                terminalOutput.appendChild(errSpan);
            }
            
            if (!result.stdout && !result.stderr) {
                terminalOutput.innerHTML = `<span style="color: #8b929e">Program exited with no output (Exit Code ${result.exit_code})</span>`;
            }
        } catch (e) {
            terminalOutput.innerHTML = `<span class="term-error">Failed to run code: ${e.message}</span>`;
        } finally {
            runBtn.disabled = false;
        }
    }
}

export function initEditor() {
    new CodeEditor('editor');
}
