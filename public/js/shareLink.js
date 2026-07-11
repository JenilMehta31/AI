document.addEventListener("DOMContentLoaded", () => {
    const shareBtn = document.getElementById("shareBtn");
    const sharePanel = document.getElementById("sharePanel");
    const shareLinkInput = document.getElementById("shareLinkInput");
    const copyBtn = document.getElementById("copyShareLinkBtn");

    if (!shareBtn || !sharePanel) return;

    const promptId = window.location.pathname.split("/").filter(Boolean).pop();

    shareBtn.addEventListener("click", async () => {
        // Already shared — just toggle the panel open so they can copy/stop sharing.
        if (shareBtn.dataset.shared === "true" && shareLinkInput.value) {
            sharePanel.style.display = sharePanel.style.display === "none" ? "block" : "none";
            return;
        }

        const originalLabel = shareBtn.innerHTML;
        shareBtn.disabled = true;
        shareBtn.innerHTML = `<i class="fas fa-spinner fa-spin"></i> Sharing...`;

        try {
            const res = await fetch(`/prompts/${promptId}/share`, { method: "POST" });
            if (!res.ok) throw new Error("Share request failed");
            const data = await res.json();

            shareLinkInput.value = data.shareUrl;
            sharePanel.style.display = "block";
            shareBtn.dataset.shared = "true";
            shareBtn.innerHTML = `<i class="fas fa-share-nodes"></i> Shared`;
        } catch (err) {
            console.error("Share error:", err);
            shareBtn.innerHTML = originalLabel;
            alert("Couldn't create a share link. Try again.");
        } finally {
            shareBtn.disabled = false;
        }
    });

    if (copyBtn) {
        copyBtn.addEventListener("click", async () => {
            try {
                await navigator.clipboard.writeText(shareLinkInput.value);
                const original = copyBtn.innerHTML;
                copyBtn.innerHTML = `<i class="fas fa-check"></i> Copied`;
                setTimeout(() => (copyBtn.innerHTML = original), 1500);
            } catch (err) {
                shareLinkInput.select();
                document.execCommand("copy");
            }
        });
    }
});
