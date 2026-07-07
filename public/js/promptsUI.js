document.addEventListener("DOMContentLoaded", () => {

    // =============================================
    //  SEARCH & FILTER (Index Page)
    // =============================================
    const searchInput = document.getElementById("promptSearch");
    const sortSelect = document.getElementById("promptSort");
    const cardsGrid = document.querySelector(".tm-cards-grid");

    if (searchInput && cardsGrid) {
        searchInput.addEventListener("input", () => {
            const query = searchInput.value.toLowerCase();
            const cards = cardsGrid.querySelectorAll(".tm-prompt-card");
            cards.forEach(card => {
                const title = (card.dataset.title || "").toLowerCase();
                const excerpt = (card.dataset.excerpt || "").toLowerCase();
                card.style.display = (title.includes(query) || excerpt.includes(query)) ? "" : "none";
            });
        });
    }

    if (sortSelect && cardsGrid) {
        sortSelect.addEventListener("change", () => {
            const cards = Array.from(cardsGrid.querySelectorAll(".tm-prompt-card"));
            const sortBy = sortSelect.value;

            cards.sort((a, b) => {
                switch (sortBy) {
                    case "newest":
                        return new Date(b.dataset.date) - new Date(a.dataset.date);
                    case "oldest":
                        return new Date(a.dataset.date) - new Date(b.dataset.date);
                    case "tokens-desc":
                        return parseInt(b.dataset.tokens) - parseInt(a.dataset.tokens);
                    case "tokens-asc":
                        return parseInt(a.dataset.tokens) - parseInt(b.dataset.tokens);
                    case "alpha":
                        return a.dataset.title.localeCompare(b.dataset.title);
                    default:
                        return 0;
                }
            });

            cards.forEach((card, i) => {
                card.style.animationDelay = `${i * 0.04}s`;
                cardsGrid.appendChild(card);
            });
        });
    }

    // =============================================
    //  COPY TO CLIPBOARD
    // =============================================
    const copyBtn = document.getElementById("copyPromptBtn");
    const promptTextarea = document.getElementById("promptContent");

    if (copyBtn && promptTextarea) {
        copyBtn.addEventListener("click", () => {
            navigator.clipboard.writeText(promptTextarea.value).then(() => {
                showCopyFeedback();
            });
        });
    }

    function showCopyFeedback() {
        const fb = document.getElementById("copyFeedback");
        if (!fb) return;
        fb.classList.add("show");
        setTimeout(() => fb.classList.remove("show"), 2000);
    }

    // =============================================
    //  EXPORT / DOWNLOAD PROMPT
    // =============================================
    const exportBtn = document.getElementById("exportPromptBtn");

    if (exportBtn && promptTextarea) {
        exportBtn.addEventListener("click", () => {
            const titleInput = document.querySelector("input[name='title']");
            const filename = (titleInput ? titleInput.value : "prompt").replace(/[^a-z0-9]/gi, "_") + ".txt";
            const blob = new Blob([promptTextarea.value], { type: "text/plain" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = filename;
            a.click();
            URL.revokeObjectURL(url);
        });
    }

    // =============================================
    //  TOKEN GAUGE (Circular)
    // =============================================
    const gaugeCircle = document.getElementById("tokenGaugeCircle");

    window.updateTokenGauge = function (count) {
        if (!gaugeCircle) return;
        const maxTokens = 4000;
        const pct = Math.min(count / maxTokens, 1);
        const circumference = 2 * Math.PI * 18;
        const offset = circumference * (1 - pct);
        gaugeCircle.style.strokeDasharray = circumference;
        gaugeCircle.style.strokeDashoffset = offset;

        // Color zones
        gaugeCircle.classList.remove("zone-green", "zone-yellow", "zone-red");
        if (count < 500) {
            gaugeCircle.classList.add("zone-green");
        } else if (count < 2000) {
            gaugeCircle.classList.add("zone-yellow");
        } else {
            gaugeCircle.classList.add("zone-red");
        }
    };

    // =============================================
    //  CHARACTER COUNTER
    // =============================================
    const charCountEl = document.getElementById("charCount");

    if (promptTextarea && charCountEl) {
        const updateCharCount = () => {
            charCountEl.textContent = `${promptTextarea.value.length} characters`;
        };
        promptTextarea.addEventListener("input", updateCharCount);
        updateCharCount();
    }

    // =============================================
    //  AUTO-RESIZE TEXTAREA
    // =============================================
    if (promptTextarea) {
        const autoResize = () => {
            promptTextarea.style.height = "auto";
            promptTextarea.style.height = Math.max(180, promptTextarea.scrollHeight) + "px";
        };
        promptTextarea.addEventListener("input", autoResize);
        // Initial resize if content exists
        if (promptTextarea.value) autoResize();
    }

    // =============================================
    //  VERSION TIMELINE EXPAND/COLLAPSE
    // =============================================
    document.querySelectorAll(".tm-timeline-item").forEach(item => {
        item.addEventListener("click", () => {
            item.classList.toggle("expanded");
        });
    });

    // =============================================
    //  CATEGORY PILLS
    // =============================================
    document.querySelectorAll(".tm-category-pill").forEach(pill => {
        pill.addEventListener("click", () => {
            document.querySelectorAll(".tm-category-pill").forEach(p => p.classList.remove("active"));
            pill.classList.add("active");
            const radio = pill.querySelector("input[type='radio']");
            if (radio) radio.checked = true;
        });
    });

    // =============================================
    //  RELATIVE TIMESTAMPS
    // =============================================
    document.querySelectorAll("[data-relative-time]").forEach(el => {
        const date = new Date(el.dataset.relativeTime);
        el.textContent = timeAgo(date);
    });

    function timeAgo(date) {
        const seconds = Math.floor((Date.now() - date) / 1000);
        const intervals = [
            { label: "yr", seconds: 31536000 },
            { label: "mo", seconds: 2592000 },
            { label: "d", seconds: 86400 },
            { label: "hr", seconds: 3600 },
            { label: "min", seconds: 60 },
        ];
        for (const { label, seconds: s } of intervals) {
            const count = Math.floor(seconds / s);
            if (count >= 1) return `${count}${label} ago`;
        }
        return "Just now";
    }

});
