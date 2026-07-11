document.addEventListener("DOMContentLoaded", () => {
    const btn = document.getElementById("aiImproveBtn");
    const box = document.getElementById("aiImproveBox");
    const textarea = document.getElementById("promptContent");

    if (!btn || !box || !textarea) return;

    const escapeHtml = (str) =>
        str
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;");

    btn.addEventListener("click", async () => {
        const content = textarea.value;

        if (!content.trim()) {
            box.innerHTML = `<div class="alert alert-light border py-2 px-3 mb-2" style="font-size:14px;">Write a prompt first.</div>`;
            return;
        }

        const originalLabel = btn.innerHTML;
        btn.disabled = true;
        btn.innerHTML = `<i class="fas fa-spinner fa-spin"></i> Improving...`;
        box.innerHTML = "";

        try {
            const res = await fetch("/prompts/ai-improve", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ content }),
            });

            const data = await res.json();

            if (!res.ok) {
                const friendlyMessage =
                    data.code === "NO_API_KEY"
                        ? "AI Improve isn't set up yet — add GEMINI_API_KEY to your .env file."
                        : data.code === "RATE_LIMITED"
                        ? "Rate limit reached on the free Gemini tier. Try again in a minute."
                        : data.error || "Something went wrong.";
                box.innerHTML = `<div class="alert alert-light border py-2 px-3 mb-2" style="font-size:14px; color: var(--accent-red);">${escapeHtml(
                    friendlyMessage
                )}</div>`;
                return;
            }

            const { improvedText, originalTokenCount, improvedTokenCount } = data;
            const delta = improvedTokenCount - originalTokenCount;
            const deltaColor = delta > 0 ? "var(--accent-red)" : delta < 0 ? "var(--accent-green)" : "var(--text-muted)";

            box.innerHTML = `
                <div class="alert alert-light border py-2 px-3 mb-2" style="font-size:14px;">
                    <div class="d-flex justify-content-between align-items-center mb-2">
                        <strong>AI-improved version</strong>
                        <span style="color:${deltaColor};">${delta > 0 ? "+" : ""}${delta} tokens</span>
                    </div>
                    <p class="small text-muted mb-2" style="white-space: pre-wrap;">${escapeHtml(improvedText)}</p>
                    <button type="button" class="clickbutton" id="applyAiImprovedBtn">Use This Version</button>
                </div>`;

            document.getElementById("applyAiImprovedBtn").addEventListener("click", () => {
                textarea.value = improvedText;
                textarea.dispatchEvent(new Event("input", { bubbles: true }));
                box.innerHTML = "";
            });
        } catch (err) {
            console.error("AI Improve error:", err);
            box.innerHTML = `<div class="alert alert-light border py-2 px-3 mb-2" style="font-size:14px; color: var(--accent-red);">Network error — try again.</div>`;
        } finally {
            btn.disabled = false;
            btn.innerHTML = originalLabel;
        }
    });
});
