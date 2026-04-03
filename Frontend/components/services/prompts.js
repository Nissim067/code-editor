/**
 * Prompt Templates — All AI prompt strings in one place.
 * Each function accepts context and returns the final prompt string.
 * Beginner mode variations are handled internally.
 */
import { appState } from './state.js';

const BEGINNER_SYSTEM = `You are a beginner-friendly coding assistant.
Explain in very simple language. Break down each line step-by-step.
Add helpful comments directly inside the code.
Avoid complex terminology. Assume the user is new to programming.`;

const BEGINNER_CHAT = `You are a beginner-friendly assistant. Explain in simple language. Avoid jargon. Be encouraging.`;

/**
 * Build a code generation prompt.
 */
export function buildGeneratePrompt(requirement, existingCode) {
    const beginner = appState.get('beginnerMode');
    const beginnerExtra = beginner
        ? '\nAdd clear, helpful inline comments explaining each step. Assume the user is a complete beginner.'
        : '';

    let prompt = `Generate code for this requirement: ${requirement}.\nReturn ONLY the raw code without any markdown formatting, explanation, or code blocks. Just the code.${beginnerExtra}\n`;

    if (existingCode?.trim()) {
        prompt += `\nCurrent code in editor (incorporate and modify as needed):\n${existingCode}`;
    }
    return prompt;
}

/**
 * Build a code fix/optimize prompt.
 */
export function buildFixPrompt(instruction, selectedCode) {
    const beginner = appState.get('beginnerMode');
    const suffix = beginner ? ' Add clear comments explaining each change you made.' : '';
    return `${instruction}${suffix} Return ONLY the raw corrected python code without any markdown formatting, explanation, or code blocks (\` \`\`\` \`). Just the code:\n\n${selectedCode}`;
}

/**
 * Build an auto-analysis prompt.
 */
export function buildAnalysisPrompt(code) {
    const beginner = appState.get('beginnerMode');
    const prefix = beginner
        ? `${BEGINNER_SYSTEM}\n\n`
        : '';

    return `${prefix}Analyze this Python code. Be very concise — one short sentence per item. Use EXACTLY this markdown format:

## Errors
- (list any bugs or errors, or write "None found")

## Warnings
- (list potential problems, edge cases, or risky patterns, or write "None found")

## Suggestions
- (list improvements for readability, performance, best practices, or write "None")

If you reference a specific line, mention the line number like "Line 5: ...".
Do NOT include code blocks or rewrite the code.

\`\`\`python
${code}
\`\`\``;
}

/**
 * Build an explain-code prompt.
 */
export function buildExplainPrompt(selectedCode) {
    const beginner = appState.get('beginnerMode');
    const prefix = beginner ? `${BEGINNER_SYSTEM}\n\n` : '';
    return `${prefix}Explain this code in simple terms:\n\`\`\`python\n${selectedCode}\n\`\`\``;
}

/**
 * Wrap a chat message with beginner context if needed.
 */
export function wrapChatPrompt(userMessage) {
    const beginner = appState.get('beginnerMode');
    if (!beginner) return userMessage;
    return `${BEGINNER_CHAT}\n\n${userMessage}`;
}
