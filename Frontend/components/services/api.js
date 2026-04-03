/**
 * API Service — All backend communication in one place.
 * Handles fetch errors, timeouts, and response parsing.
 */

const API_BASE = 'http://localhost:8000';
const FETCH_TIMEOUT_MS = 60000; // 60s for AI responses

/**
 * Creates an AbortController with a timeout.
 */
function createTimeout(ms) {
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), ms);
    return { signal: controller.signal, clear: () => clearTimeout(id) };
}

/**
 * Parse a fetch response, throwing on HTTP errors.
 */
async function parseResponse(res) {
    if (!res.ok) {
        let detail = `API Error: ${res.status}`;
        try {
            const data = await res.json();
            detail = data.detail || detail;
        } catch (e) { /* response wasn't JSON */ }
        throw new Error(detail);
    }
    return res.json();
}

/**
 * Send a non-streaming AI request.
 * @param {string} prompt
 * @param {string[]} images — base64 image strings
 * @param {string} model — AI model name
 * @param {string|null} codeContext — current editor code
 * @returns {Promise<{response: string}>}
 */
export async function sendToAI(prompt, images = [], model = 'codellama', codeContext = null) {
    const payload = { prompt, model };
    if (images.length > 0) payload.images = images;
    if (codeContext) payload.code_context = codeContext;

    const timeout = createTimeout(FETCH_TIMEOUT_MS);

    try {
        const res = await fetch(`${API_BASE}/ai/chat`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
            signal: timeout.signal,
        });
        return await parseResponse(res);
    } catch (err) {
        if (err.name === 'AbortError') throw new Error('Request timed out. Is Ollama running?');
        throw err;
    } finally {
        timeout.clear();
    }
}

/**
 * Stream AI response tokens via Server-Sent Events.
 * @param {string} prompt
 * @param {string[]} images
 * @param {string} model
 * @param {string|null} codeContext
 * @param {function} onToken — (token, fullText) => void
 * @param {AbortSignal} [abortSignal] — optional signal to cancel the stream
 * @returns {Promise<string>} full accumulated response
 */
export async function streamFromAI(prompt, images = [], model = 'codellama', codeContext = null, onToken, abortSignal = null) {
    const payload = { prompt, model };
    if (images.length > 0) payload.images = images;
    if (codeContext) payload.code_context = codeContext;

    // Use provided signal or create a 90s safety timeout
    let internalTimeout = null;
    let signal = abortSignal;
    if (!signal) {
        internalTimeout = createTimeout(90000);
        signal = internalTimeout.signal;
    }

    const res = await fetch(`${API_BASE}/ai/chat/stream`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal,
    });

    if (!res.ok) {
        let detail = `Stream error: ${res.status}`;
        try { const d = await res.json(); detail = d.detail || detail; } catch (e) {}
        if (internalTimeout) internalTimeout.clear();
        throw new Error(detail);
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let fullText = '';
    let buffer = '';

    try {
        while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop(); // Keep incomplete line

            for (const line of lines) {
                if (!line.startsWith('data: ')) continue;
                try {
                    const data = JSON.parse(line.slice(6));
                    if (data.error) throw new Error(data.error);
                    if (data.done) return fullText;
                    if (data.token) {
                        fullText += data.token;
                        onToken(data.token, fullText);
                    }
                } catch (e) {
                    if (e.message !== 'Unexpected end of JSON input') throw e;
                }
            }
        }
    } finally {
        reader.releaseLock();
        if (internalTimeout) internalTimeout.clear();
    }

    return fullText;
}

/**
 * Execute Python code on the backend.
 * @param {string} code
 * @param {string} stdin
 * @returns {Promise<{stdout: string, stderr: string, exit_code: number}>}
 */
export async function runPythonCode(code, stdin = '') {
    const timeout = createTimeout(15000); // 15s for execution

    try {
        const res = await fetch(`${API_BASE}/run/python`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ code, stdin }),
            signal: timeout.signal,
        });
        return await parseResponse(res);
    } catch (err) {
        if (err.name === 'AbortError') throw new Error('Execution timed out.');
        throw err;
    } finally {
        timeout.clear();
    }
}