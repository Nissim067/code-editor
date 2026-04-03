/**
 * ChatAssistant — Handles the AI chat panel.
 * Uses shared prompt templates and state.
 * Owns: message display, streaming, image upload, code actions.
 */
import { streamFromAI } from './services/api.js';
import { buildExplainPrompt, wrapChatPrompt } from './services/prompts.js';

class ChatAssistant {
    constructor() {
        this.chatInput = document.getElementById('chat-input');
        this.chatSubmit = document.getElementById('chat-submit');
        this.chatMessages = document.getElementById('chat-messages');
        this.imageUpload = document.getElementById('image-upload');
        this.uploadBtn = document.getElementById('upload-btn');
        this.imagePreviewContainer = document.getElementById('image-preview-container');
        this.imagePreview = document.getElementById('image-preview');
        this.removeImageBtn = document.getElementById('remove-image');
        this.modelSelector = document.getElementById('model-selector');
        this.clearChatBtn = document.getElementById('clear-chat-btn');
        this.explainCodeBtn = document.getElementById('explain-code-btn');

        this.currentBase64Image = null;
        this.init();
    }

    init() {
        this.setupEventListeners();
        window.triggerExplainCode = () => this.handleExplainCode();
    }

    // ─── Event Listeners ─────────────────────────────────────────────

    setupEventListeners() {
        this.clearChatBtn?.addEventListener('click', () => {
            this.chatMessages.innerHTML = '';
        });

        this.explainCodeBtn?.addEventListener('click', () => this.handleExplainCode());
        this.uploadBtn?.addEventListener('click', () => this.imageUpload.click());
        this.imageUpload?.addEventListener('change', (e) => this.handleImageUpload(e));
        this.removeImageBtn?.addEventListener('click', () => this.handleRemoveImage());
        this.chatSubmit?.addEventListener('click', () => this.sendMessage());

        this.chatInput?.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.sendMessage();
        });
    }

    // ─── Explain Code ────────────────────────────────────────────────

    handleExplainCode() {
        if (!window.editor) return;
        const selection = window.editor.getSelection();
        const selectedCode = window.editor.getModel().getValueInRange(selection);

        if (!selectedCode.trim()) {
            this.appendMessage('error', 'Please select some code to explain.');
            return;
        }

        // Show clean label to user, send full prompt to AI
        const snippet = selectedCode.length > 80 ? selectedCode.substring(0, 80) + '...' : selectedCode;
        this.sendMessage({
            displayText: `✨ Explain: ${snippet}`,
            aiPrompt: buildExplainPrompt(selectedCode)
        });
    }

    // ─── Image Handling ──────────────────────────────────────────────

    handleImageUpload(e) {
        const file = e.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            this.currentBase64Image = event.target.result;
            this.imagePreview.src = this.currentBase64Image;
            this.imagePreviewContainer.style.display = 'inline-block';
        };
        reader.onerror = () => {
            this.appendMessage('error', 'Failed to read image file.');
        };
        reader.readAsDataURL(file);
    }

    handleRemoveImage() {
        this.currentBase64Image = null;
        this.imagePreview.src = '';
        this.imagePreviewContainer.style.display = 'none';
        this.imageUpload.value = '';
    }

    // ─── Send Message ────────────────────────────────────────────────

    async sendMessage(overrideMsg = null) {
        // overrideMsg can be: null (use input), string, or {displayText, aiPrompt}
        let displayMsg, aiMsg;

        if (overrideMsg && typeof overrideMsg === 'object' && overrideMsg.aiPrompt) {
            displayMsg = overrideMsg.displayText;
            aiMsg = overrideMsg.aiPrompt;
        } else if (typeof overrideMsg === 'string') {
            displayMsg = overrideMsg;
            aiMsg = overrideMsg;
        } else {
            displayMsg = this.chatInput.value.trim();
            aiMsg = wrapChatPrompt(displayMsg);
        }

        if (!displayMsg && !this.currentBase64Image) return;

        // Display user message (clean, no system prompt)
        const attachStr = this.currentBase64Image ? ' [📎 Image Attached]' : '';
        this.appendMessage('user', displayMsg + attachStr);

        if (!overrideMsg || (typeof overrideMsg === 'object')) {
            this.chatInput.value = '';
        }
        this.setControlsEnabled(false);

        const imagesArray = this.currentBase64Image ? [this.currentBase64Image.split(',')[1]] : [];
        this.handleRemoveImage();

        // Show typing indicator
        const loadingId = `loading-${Date.now()}`;
        this.showLoadingIndicator(loadingId);

        // Create AI message div for streaming
        const aiDiv = document.createElement('div');
        aiDiv.className = 'message ai-message streaming-message';
        aiDiv.style.display = 'none';

        const cursor = document.createElement('span');
        cursor.className = 'streaming-cursor';

        this.chatMessages.appendChild(aiDiv);

        try {
            const selectedModel = this.modelSelector?.value || 'codellama';
            const codeContext = window.editor ? window.editor.getValue() : null;
            let firstToken = true;

            await streamFromAI(aiMsg, imagesArray, selectedModel, codeContext, (token, fullText) => {
                if (firstToken) {
                    this.removeLoadingIndicator(loadingId);
                    aiDiv.style.display = '';
                    firstToken = false;
                }

                const processedText = this.preprocessAIText(fullText);
                aiDiv.innerHTML = marked.parse(processedText);
                aiDiv.appendChild(cursor);
                this.scrollToBottom();
            });

            // Streaming complete
            cursor.remove();
            aiDiv.classList.remove('streaming-message');
            this.enhanceCodeBlocks(aiDiv);

        } catch (err) {
            this.removeLoadingIndicator(loadingId);
            cursor.remove();
            if (aiDiv.style.display === 'none') aiDiv.remove();
            this.appendMessage('error', 'Error connecting to AI. Is the backend running?');
            console.error('[Chat]', err);
        } finally {
            this.setControlsEnabled(true);
            this.chatInput?.focus();
        }
    }

    // ─── UI Helpers ──────────────────────────────────────────────────

    setControlsEnabled(enabled) {
        if (this.chatInput) this.chatInput.disabled = !enabled;
        if (this.chatSubmit) this.chatSubmit.disabled = !enabled;
        if (this.uploadBtn) this.uploadBtn.disabled = !enabled;
    }

    showLoadingIndicator(id) {
        const loadingDiv = document.createElement('div');
        loadingDiv.id = id;
        loadingDiv.className = 'message ai-message loading-animation';
        loadingDiv.innerHTML = '<span class="dot"></span><span class="dot"></span><span class="dot"></span> Generating...';
        this.chatMessages.appendChild(loadingDiv);
        this.scrollToBottom();
    }

    removeLoadingIndicator(id) {
        document.getElementById(id)?.remove();
    }

    scrollToBottom() {
        this.chatMessages.scrollTop = this.chatMessages.scrollHeight;
    }

    appendMessage(sender, text) {
        const div = document.createElement('div');
        div.className = `message ${sender}-message`;

        if (sender === 'ai') {
            const processedText = this.preprocessAIText(text);
            div.innerHTML = marked.parse(processedText);
            this.enhanceCodeBlocks(div);
        } else {
            div.textContent = text;
        }

        this.chatMessages.appendChild(div);
        this.scrollToBottom();
    }

    // ─── Text Processing ─────────────────────────────────────────────

    preprocessAIText(text) {
        return text
            .replace(/\[PYTHON\]/gi, '\n```python\n')
            .replace(/\[\/PYTHON\]/gi, '\n```\n')
            .replace(/\[TESTS\]/gi, '\n```python\n# Tests\n')
            .replace(/\[\/TESTS\]/gi, '\n```\n');
    }

    enhanceCodeBlocks(container) {
        container.querySelectorAll('pre').forEach((pre) => {
            const codeBlock = pre.querySelector('code');
            if (codeBlock) {
                try { hljs.highlightElement(codeBlock); } catch (e) { /* highlight fail is non-critical */ }
                this.addCodeActions(pre, codeBlock.innerText);
            }
        });
    }

    addCodeActions(pre, code) {
        const actionContainer = document.createElement('div');
        actionContainer.className = 'code-actions';

        actionContainer.appendChild(this.createActionButton(
            '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M12 5l7 7-7 7"/></svg> Insert',
            'Insert into editor',
            () => { if (window.editor) window.editor.setValue(code); }
        ));

        actionContainer.appendChild(this.createActionButton(
            '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg> Copy',
            'Copy code',
            (btn) => {
                navigator.clipboard.writeText(code).then(() => {
                    const original = btn.innerHTML;
                    btn.innerHTML = '✔ Copied!';
                    setTimeout(() => btn.innerHTML = original, 2000);
                }).catch(() => { /* clipboard fail is non-critical */ });
            }
        ));

        pre.appendChild(actionContainer);
    }

    createActionButton(html, title, onClick) {
        const btn = document.createElement('button');
        btn.className = 'code-action-btn';
        btn.innerHTML = html;
        btn.title = title;
        btn.onclick = () => onClick(btn);
        return btn;
    }
}

export function initChat() {
    new ChatAssistant();
}
