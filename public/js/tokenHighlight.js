document.addEventListener("DOMContentLoaded", () => {
    const textarea = document.getElementById("promptContent");
    const highlightView = document.getElementById("tokenHighlightView");

    if (!textarea || !highlightView) return;

    const NUM_COLORS = 6;
    let debounceTimer;

    const escapeHtml = (str) =>
        str
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;");

    const renderChunks = (chunks) => {
        if (!chunks.length) {
            highlightView.innerHTML = `<span class="tm-token-highlight-empty">Start typing to see token boundaries...</span>`;
            return;
        }

        const html = chunks
            .map((chunk, i) => {
                const colorClass = `tm-token-${i % NUM_COLORS}`;
                const title = `Token ${i + 1} of ${chunks.length}`;
                return `<span class="tm-token ${colorClass}" title="${title}">${escapeHtml(chunk)}</span>`;
            })
            .join("");

        highlightView.innerHTML = html;
    };

    const updateHighlight = async () => {
        const content = textarea.value;

        if (!content) {
            renderChunks([]);
            return;
        }

        try {
            const res = await fetch("/prompts/tokenize-chunks", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ content }),
            });
            if (!res.ok) throw new Error("Tokenize-chunks request failed");
            const data = await res.json();
            renderChunks(data.chunks || []);
        } catch (err) {
            console.error("Token highlight error:", err);
        }
    };

    textarea.addEventListener("input", () => {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(updateHighlight, 400);
    });

    updateHighlight();
});
