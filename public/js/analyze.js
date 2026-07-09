document.addEventListener("DOMContentLoaded", () => {
    const btn = document.getElementById("analyzeBtn");
    const box = document.getElementById("suggestionsBox");
    const textarea = document.getElementById("promptContent");

    if (!btn) return;

    btn.addEventListener("click", async () => {
        const content = textarea.value;
        box.innerHTML = `<div class="text-muted small">Analyzing...</div>`;

        try {
            const res = await fetch("/prompts/analyze", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ content }),
            });
            const data = await res.json();
            renderResults(data);
        } catch (err) {
            box.innerHTML = `<div class="text-danger small">Something went wrong analyzing this prompt.</div>`;
        }
    });

    function renderResults(data) {
        const { suggestions, originalTokenCount, optimizedText, optimizedTokenCount } = data;
        const saved = originalTokenCount - optimizedTokenCount;

        let html = "";

        if (!suggestions.length) {
            html += `<div class="alert alert-success py-2 px-3" style="font-size:14px;">No obvious inefficiencies detected.</div>`;
        } else {
            html += suggestions
                .map((s) => {
                    if (s.type === "filler") {
                        return `
                            <div class="alert alert-warning py-2 px-3 mb-2" style="font-size:14px;">
                                <div class="d-flex justify-content-between">
                                    <span>"<strong>${s.phrase}</strong>" — found ${s.occurrences}×</span>
                                    <span class="text-success">~${s.tokensSaved} tokens</span>
                                </div>
                                <div class="text-muted small">Suggested: ${s.replacement}</div>
                            </div>`;
                    }
                    return `
                        <div class="alert alert-light border py-2 px-3 mb-2" style="font-size:14px;">
                            <div class="d-flex justify-content-between">
                                <span>${escapeHtml(s.phrase)} — found ${s.occurrences}×</span>
                                ${s.tokensSaved ? `<span class="text-success">~${s.tokensSaved} tokens</span>` : ""}
                            </div>
                            <div class="text-muted small">${escapeHtml(s.note || "")}</div>
                        </div>`;
                })
                .join("");
        }

        if (saved > 0) {
            html += `
                <div class="border rounded-3 p-3 mt-3">
                    <div class="d-flex justify-content-between align-items-center mb-2">
                        <strong>Optimized Prompt</strong>
                        <span class="feature-tag">${optimizedTokenCount} tokens (saved ${saved})</span>
                    </div>
                    <p class="small text-muted mb-2" style="white-space: pre-wrap;">${escapeHtml(optimizedText)}</p>
                    <button type="button" class="clickbutton" id="applyOptimizedBtn">Use This Version</button>
                </div>`;
        }

        box.innerHTML = html;

        const applyBtn = document.getElementById("applyOptimizedBtn");
        if (applyBtn) {
            applyBtn.addEventListener("click", () => {
                textarea.value = optimizedText;
                textarea.dispatchEvent(new Event("input"));
            });
        }
    }

    function escapeHtml(str) {
        return str
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;");
    }
});