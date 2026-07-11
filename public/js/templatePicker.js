document.addEventListener("DOMContentLoaded", () => {
    const dataEl = document.getElementById("promptTemplatesData");
    const titleInput = document.getElementById("promptTitle");
    const contentTextarea = document.getElementById("promptContent");

    if (!dataEl || !titleInput || !contentTextarea) return;

    let templates = [];
    try {
        templates = JSON.parse(dataEl.textContent);
    } catch (err) {
        console.error("Failed to parse prompt templates:", err);
        return;
    }

    document.querySelectorAll(".tm-template-card").forEach((card) => {
        card.addEventListener("click", () => {
            const template = templates.find((t) => t.id === card.dataset.templateId);
            if (!template) return;

            titleInput.value = template.label;
            contentTextarea.value = template.content;

            // Reuse the existing category-pill click handling (active class + radio check)
            // rather than duplicating that logic here.
            const matchingPill = document.querySelector(
                `.tm-category-pill input[value="${template.category}"]`
            );
            if (matchingPill) {
                matchingPill.closest(".tm-category-pill").click();
            }

            // Trigger the live token counter / highlight panel, which listen for "input"
            contentTextarea.dispatchEvent(new Event("input", { bubbles: true }));

            document.querySelectorAll(".tm-template-card").forEach((c) => c.classList.remove("active"));
            card.classList.add("active");

            contentTextarea.scrollIntoView({ behavior: "smooth", block: "center" });
        });
    });
});
