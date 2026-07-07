document.addEventListener("DOMContentLoaded", () => {
    const textarea = document.getElementById("promptContent");
    const counterEl = document.getElementById("tokenCounter");
    const costEl = document.getElementById("costDisplay");
    const modelSelect = document.getElementById("modelSelect");
    const rateInput = document.getElementById("rateInput");
    const scaleInput = document.getElementById("scaleInput");
    const scaleCostEl = document.getElementById("scaleCostDisplay");
    const charCountEl = document.getElementById("charCount");
    const wordCountEl = document.getElementById("wordCount");
    const rulerFill = document.getElementById("tokenRulerFill");
    const rulerStart = document.getElementById("rulerStart");
    const rulerMid = document.getElementById("rulerMid");
    const rulerEnd = document.getElementById("rulerEnd");

    if (!textarea || !counterEl) return;

    let debounceTimer;
    let currentTokenCount = 0;

    const updateCost = () => {
        const rate = parseFloat(rateInput?.value) || 0;
        const perRequestCost = (currentTokenCount / 1000000) * rate;

        if (costEl) costEl.textContent = `$${perRequestCost.toFixed(4)}`;

        if (scaleCostEl && scaleInput) {
            const requestsPerDay = parseFloat(scaleInput.value) || 0;
            const dailyCost = perRequestCost * requestsPerDay;
            const yearlyCost = dailyCost * 365;
            scaleCostEl.textContent = `$${dailyCost.toFixed(2)}/day (~$${yearlyCost.toFixed(0)}/yr)`;
        }
    };

    const updateRuler = () => {
        if (!rulerFill) return;
        const maxTokens = 4000;
        const pct = Math.min(currentTokenCount / maxTokens, 1) * 100;
        rulerFill.style.width = pct + "%";

        if (rulerStart) rulerStart.textContent = "0";
        if (rulerMid) rulerMid.textContent = Math.round(currentTokenCount / 2);
        if (rulerEnd) rulerEnd.textContent = currentTokenCount + " tokens";
    };

    const updateWordAndCharCount = () => {
        const text = textarea.value;
        if (charCountEl) charCountEl.textContent = text.length;
        if (wordCountEl) {
            const words = text.trim().split(/\s+/).filter(w => w).length;
            wordCountEl.textContent = words;
        }
    };

    const updateCount = async () => {
        const content = textarea.value;
        updateWordAndCharCount();

        try {
            const res = await fetch("/prompts/count", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ content }),
            });
            if (!res.ok) throw new Error("Count request failed");
            const data = await res.json();
            currentTokenCount = data.tokenCount;
            counterEl.textContent = currentTokenCount;
            updateCost();
            updateRuler();

            // Update the token gauge if available
            if (typeof window.updateTokenGauge === "function") {
                window.updateTokenGauge(currentTokenCount);
            }
        } catch (err) {
            console.error("Token count error:", err);
        }
    };

    textarea.addEventListener("input", () => {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(updateCount, 400);
    });

    if (modelSelect) {
        modelSelect.addEventListener("change", () => {
            rateInput.value = modelSelect.value;
            updateCost();
        });
    }

    if (rateInput) rateInput.addEventListener("input", updateCost);
    if (scaleInput) scaleInput.addEventListener("input", updateCost);

    updateCount();
});