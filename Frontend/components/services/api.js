export async function sendToAI(prompt, images = [], model = 'codellama', codeContext = null) {
    const payload = { prompt, model };
    if (images.length > 0) {
        payload.images = images;
    }
    if (codeContext) {
        payload.code_context = codeContext;
    }

    const res = await fetch("http://localhost:8000/ai/chat", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
    });

    return await res.json();
}

export async function runPythonCode(code, stdin = "") {
    const res = await fetch("http://localhost:8000/run/python", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({ code, stdin })
    });
    
    if (!res.ok) {
        let errMsg = "API Error: " + res.status;
        try {
            const errData = await res.json();
            errMsg = errData.detail || errMsg;
        } catch (e) {}
        throw new Error(errMsg);
    }
    
    return await res.json();
}