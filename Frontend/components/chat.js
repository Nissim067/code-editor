import { sendToAI } from './services/api.js';

class ChatAssistant {
    constructor() {
        this.chatInput = document.getElementById("chat-input");
        this.chatSubmit = document.getElementById("chat-submit");
        this.chatMessages = document.getElementById("chat-messages");
        this.imageUpload = document.getElementById("image-upload");
        this.uploadBtn = document.getElementById("upload-btn");
        this.imagePreviewContainer = document.getElementById("image-preview-container");
        this.imagePreview = document.getElementById("image-preview");
        this.removeImageBtn = document.getElementById("remove-image");
        this.modelSelector = document.getElementById("model-selector");
        this.clearChatBtn = document.getElementById("clear-chat-btn");
        this.explainCodeBtn = document.getElementById("explain-code-btn");

        this.currentBase64Image = null;
        this.init();
    }

    init() {
        this.setupEventListeners();
        window.triggerExplainCode = () => this.handleExplainCode();
    }

    setupEventListeners() {
        this.clearChatBtn.addEventListener('click', () => {
            this.chatMessages.innerHTML = '';
        });

        if (this.explainCodeBtn) {
            this.explainCodeBtn.addEventListener('click', () => this.handleExplainCode());
        }

        this.uploadBtn.addEventListener('click', () => this.imageUpload.click());

        this.imageUpload.addEventListener('change', (e) => this.handleImageUpload(e));

        this.removeImageBtn.addEventListener('click', () => this.handleRemoveImage());

        this.chatSubmit.addEventListener('click', () => this.sendMessage());

        this.chatInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.sendMessage();
            }
        });
    }

    handleExplainCode() {
        if (!window.editor) return;
        const selection = window.editor.getSelection();
        const selectedCode = window.editor.getModel().getValueInRange(selection);
        
        if (!selectedCode.trim()) {
            alert("Please select some code to explain.");
            return;
        }
        
        this.sendMessage(`Explain this code in simple terms:\n\`\`\`python\n${selectedCode}\n\`\`\``);
    }

    handleImageUpload(e) {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (event) => {
                this.currentBase64Image = event.target.result;
                this.imagePreview.src = this.currentBase64Image;
                this.imagePreviewContainer.style.display = 'inline-block';
            };
            reader.readAsDataURL(file);
        }
    }

    handleRemoveImage() {
        this.currentBase64Image = null;
        this.imagePreview.src = '';
        this.imagePreviewContainer.style.display = 'none';
        this.imageUpload.value = '';
    }

    async sendMessage(overrideMsg = null) {
        const msg = typeof overrideMsg === 'string' ? overrideMsg : this.chatInput.value.trim();
        if (!msg && !this.currentBase64Image) return;

        // Display user message
        const attachStr = this.currentBase64Image ? " [📎 Image Attached]" : "";
        this.appendMessage('user', msg + attachStr);
        
        if (typeof overrideMsg !== 'string') {
            this.chatInput.value = '';
        }
        this.setControlsEnabled(false);

        const imagesArray = this.currentBase64Image ? [this.currentBase64Image.split(',')[1]] : [];
        
        // Hide preview after sending
        this.handleRemoveImage();

        const loadingId = `loading-${Date.now()}`;
        this.showLoadingIndicator(loadingId);

        try {
            const selectedModel = this.modelSelector.value;
            const codeContext = window.editor ? window.editor.getValue() : null;

            const res = await sendToAI(msg, imagesArray, selectedModel, codeContext);
            this.removeLoadingIndicator(loadingId);
            
            this.appendMessage('ai', res.response);
        } catch (err) {
            this.removeLoadingIndicator(loadingId);
            this.appendMessage('error', 'Error connecting to AI. Is the backend running?');
            console.error(err);
        } finally {
            this.setControlsEnabled(true);
            this.chatInput.focus();
        }
    }

    setControlsEnabled(enabled) {
        this.chatInput.disabled = !enabled;
        this.chatSubmit.disabled = !enabled;
        this.uploadBtn.disabled = !enabled;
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
                hljs.highlightElement(codeBlock);
                this.addCodeActions(pre, codeBlock.innerText);
            }
        });
    }

    addCodeActions(pre, code) {
        const actionContainer = document.createElement('div');
        actionContainer.className = 'code-actions';
        
        const insertBtn = this.createActionButton(
            '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M12 5l7 7-7 7"/></svg> Insert',
            "Insert into editor",
            () => {
                if (window.editor) {
                    window.editor.setValue(code);
                }
            }
        );

        const copyBtn = this.createActionButton(
            '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg> Copy',
            "Copy code",
            () => {
                navigator.clipboard.writeText(code);
                const originalHtml = copyBtn.innerHTML;
                copyBtn.innerHTML = '✔ Copied!';
                setTimeout(() => copyBtn.innerHTML = originalHtml, 2000);
            }
        );

        actionContainer.appendChild(insertBtn);
        actionContainer.appendChild(copyBtn);
        pre.appendChild(actionContainer);
    }

    createActionButton(html, title, onClick) {
        const btn = document.createElement('button');
        btn.className = 'code-action-btn';
        btn.innerHTML = html;
        btn.title = title;
        btn.onclick = onClick;
        return btn;
    }
}

export function initChat() {
    new ChatAssistant();
}
