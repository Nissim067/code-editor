/**
 * Analysis â€” AI Watch toggle, auto-analysis, floating card, post-processing.
 * Owns the analysis float card lifecycle and line highlights.
 */
import { appState } from './services/state.js';
import { streamFromAI } from './services/api.js';
import { buildAnalysisPrompt } from './services/prompts.js';

let analysisTimer = null;
let lastAnalyzedCode = '';
let analysisDecorations = [];
let analysisAbortController = null;

/**
 * Initialize the AI Watch system.
 * @param {object} editor â€” Monaco editor instance
 */
export function setupAIWatch(editor) {
    const watchBtn = document.getElementById('ai-watch-btn');
    const floatCard = document.getElementById('analysis-float');
    const closeFloat = document.getElementById('close-analysis-float');

    if (watchBtn) {
        watchBtn.addEventListener('click', () => {
            const isOn = appState.toggle('aiWatchEnabled');
            watchBtn.classList.toggle('active', isOn);
            watchBtn.title = isOn ? 'AI watching: ON' : 'AI watching: OFF';
            showWatchStatus(isOn ? 'ON' : 'OFF');

            if (!isOn) {
                if (floatCard) floatCard.classList.add('hidden');
                clearAnalysisDecorations(editor);
                if (analysisTimer) { clearTimeout(analysisTimer); analysisTimer = null; }
                const badge = document.getElementById('ai-watch-badge');
                if (badge) badge.style.display = 'none';
            }
        });
    }

    if (closeFloat && floatCard) {
        closeFloat.addEventListener('click', () => floatCard.classList.add('hidden'));
    }
}

/**
 * Setup debounced auto-analysis on content changes.
 * @param {object} editor â€” Monaco editor instance
 * @param {function} clearGhostText â€” callback to clear ghost suggestions
 */
export function setupAutoAnalysis(editor, clearGhostText) {
    editor.onDidChangeModelContent(() => {
        if (!appState.get('aiWatchEnabled')) return;

        if (analysisTimer) clearTimeout(analysisTimer);
        // Cancel any in-flight analysis stream
        if (analysisAbortController) {
            analysisAbortController.abort();
            analysisAbortController = null;
        }
        clearGhostText();

        analysisTimer = setTimeout(() => runAutoAnalysis(editor), 2000);
    });
}

// â”€â”€â”€ Private Helpers â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function showWatchStatus(text) {
    const status = document.getElementById('ai-watch-status');
    if (!status) return;
    status.textContent = text;
    status.classList.add('visible');
    setTimeout(() => status.classList.remove('visible'), 1500);
}

async function runAutoAnalysis(editor) {
    if (!appState.get('aiWatchEnabled')) return;

    const code = editor.getValue().trim();
    if (!code || code.length < 10 || code === lastAnalyzedCode) return;

    lastAnalyzedCode = code;

    // Cancel previous in-flight analysis
    if (analysisAbortController) analysisAbortController.abort();
    analysisAbortController = new AbortController();

    const watchBtn = document.getElementById('ai-watch-btn');
    const floatCard = document.getElementById('analysis-float');
    const analysisContent = document.getElementById('analysis-content');

    if (!analysisContent) return;

    // Set analyzing state
    if (watchBtn) {
        watchBtn.classList.add('analyzing');
        watchBtn.classList.remove('active');
    }
    showWatchStatus('Analyzing...');

    // Show float with loading shimmer
    if (floatCard) floatCard.classList.remove('hidden');
    analysisContent.innerHTML = `
        <div class="analysis-loading">
            <div class="analysis-loading-header">
                <div class="analysis-spinner"></div>
                <span class="analysis-loading-text">Analyzing your code...</span>
            </div>
            <div class="shimmer-block"><div class="shimmer-line"></div><div class="shimmer-line"></div><div class="shimmer-line"></div></div>
            <div class="shimmer-block"><div class="shimmer-line"></div><div class="shimmer-line"></div></div>
        </div>
    `;

    const modelSelector = document.getElementById('model-selector');
    const selectedModel = modelSelector ? modelSelector.value : 'codellama';
    const prompt = buildAnalysisPrompt(code);

    const cursor = document.createElement('span');
    cursor.className = 'streaming-cursor';

    try {
        let firstToken = true;

        await streamFromAI(prompt, [], selectedModel, null, (token, fullText) => {
            if (firstToken) {
                analysisContent.innerHTML = '';
                firstToken = false;
            }
            analysisContent.innerHTML = typeof marked !== 'undefined' ? marked.parse(fullText) : fullText;
            analysisContent.appendChild(cursor);

            const floatBody = document.getElementById('analysis-float-body');
            if (floatBody) floatBody.scrollTop = floatBody.scrollHeight;
        }, analysisAbortController?.signal);

        cursor.remove();
        postProcessAnalysis(analysisContent, editor);

        if (watchBtn) {
            watchBtn.classList.remove('analyzing');
            watchBtn.classList.add('active');
        }
        showWatchStatus('Done');

        if (typeof hljs !== 'undefined') {
            analysisContent.querySelectorAll('pre code').forEach(block => {
                try { hljs.highlightElement(block); } catch (e) { /* non-critical */ }
            });
        }

    } catch (err) {
        // Silently ignore abort errors (expected when user types during analysis)
        if (err.name === 'AbortError') {
            if (watchBtn) { watchBtn.classList.remove('analyzing'); watchBtn.classList.add('active'); }
            return;
        }
        console.error('[Analysis] Auto-analysis error:', err);
        if (watchBtn) {
            watchBtn.classList.remove('analyzing');
            watchBtn.classList.add('active');
        }
        showWatchStatus('Failed');
        const errMsg = document.createElement('div');
        errMsg.style.cssText = 'text-align:center; padding: 20px; color: #666;';
        const title = document.createElement('p');
        title.style.cssText = 'color: #f87171; font-size: 13px; margin: 0 0 4px;';
        title.textContent = 'Analysis failed';
        const detail = document.createElement('p');
        detail.style.cssText = 'font-size: 11px; margin: 0;';
        detail.textContent = err.message || 'Could not connect to AI backend.';
        errMsg.appendChild(title);
        errMsg.appendChild(detail);
        analysisContent.innerHTML = '';
        analysisContent.appendChild(errMsg);
    } finally {
        analysisAbortController = null;
    }
}

// â”€â”€â”€ Post-Process into Section Cards â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function postProcessAnalysis(container, editor) {
    const sectionConfig = {
        'errors':       { icon: 'ðŸ”´', cssClass: 'section-errors', label: 'Errors' },
        'warnings':     { icon: 'ðŸŸ¡', cssClass: 'section-warnings', label: 'Warnings' },
        'suggestions':  { icon: 'ðŸ”µ', cssClass: 'section-suggestions', label: 'Suggestions' },
        'improvements': { icon: 'ðŸ”µ', cssClass: 'section-suggestions', label: 'Improvements' },
    };

    const children = Array.from(container.children);
    const sections = [];
    let currentSection = null;

    for (const child of children) {
        if (['H1', 'H2', 'H3'].includes(child.tagName)) {
            if (currentSection) sections.push(currentSection);
            const headerText = child.textContent.toLowerCase().trim();
            const matchedKey = Object.keys(sectionConfig).find(k => headerText.includes(k));
            currentSection = {
                config: matchedKey
                    ? sectionConfig[matchedKey]
                    : { icon: 'ðŸ“‹', cssClass: 'section-suggestions', label: child.textContent },
                elements: []
            };
        } else if (currentSection) {
            currentSection.elements.push(child);
        } else {
            currentSection = { config: { icon: 'ðŸ“‹', cssClass: 'section-success', label: 'Analysis' }, elements: [child] };
        }
    }
    if (currentSection) sections.push(currentSection);

    let totalIssues = 0;
    const lineNumbers = [];
    container.innerHTML = '';

    for (const section of sections) {
        const card = document.createElement('div');
        card.className = `analysis-section ${section.config.cssClass}`;

        let itemCount = 0;
        section.elements.forEach(el => {
            if (el.tagName === 'UL' || el.tagName === 'OL') {
                el.querySelectorAll('li').forEach(li => {
                    const text = li.textContent.toLowerCase();
                    if ((!text.includes('none found') && !text.includes('none')) || text.length > 10) itemCount++;
                    const lineMatch = li.textContent.match(/[Ll]ine\s+(\d+)/g);
                    if (lineMatch) lineMatch.forEach(m => {
                        const num = parseInt(m.replace(/[Ll]ine\s+/, ''));
                        if (num > 0) lineNumbers.push(num);
                    });
                });
            }
        });

        if (section.config.cssClass !== 'section-success') totalIssues += itemCount;

        const header = document.createElement('div');
        header.className = 'analysis-section-header';
        header.innerHTML = `<span class="section-icon">${section.config.icon}</span><span>${section.config.label}</span>${itemCount > 0 ? `<span class="section-count">${itemCount}</span>` : ''}`;
        card.appendChild(header);

        const body = document.createElement('div');
        body.className = 'analysis-section-body';
        section.elements.forEach(el => body.appendChild(el.cloneNode(true)));
        card.appendChild(body);

        container.appendChild(card);
    }

    // Update badges
    const badge = document.getElementById('ai-watch-badge');
    const floatBadge = document.getElementById('analysis-float-badge');
    if (badge) {
        badge.textContent = totalIssues;
        badge.style.display = totalIssues > 0 ? 'inline-flex' : 'none';
    }
    if (floatBadge) {
        floatBadge.textContent = totalIssues;
        floatBadge.style.display = totalIssues > 0 ? 'inline-flex' : 'none';
    }

    highlightLines(editor, lineNumbers);
}

// â”€â”€â”€ Line Highlights â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function highlightLines(editor, lineNumbers) {
    clearAnalysisDecorations(editor);
    if (lineNumbers.length === 0) return;

    const model = editor.getModel();
    const maxLine = model.getLineCount();

    const decorations = lineNumbers
        .filter(n => n >= 1 && n <= maxLine)
        .map(lineNum => ({
            range: new monaco.Range(lineNum, 1, lineNum, 1),
            options: {
                isWholeLine: true,
                className: 'analysis-line-highlight',
                overviewRuler: { color: '#f59e0b', position: monaco.editor.OverviewRulerLane.Left }
            }
        }));

    analysisDecorations = editor.deltaDecorations([], decorations);
}

function clearAnalysisDecorations(editor) {
    analysisDecorations = editor.deltaDecorations(analysisDecorations, []);
}

export { clearAnalysisDecorations };


