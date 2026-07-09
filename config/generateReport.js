const modelRates = require("./modelRates.js");

const COLORS = {
    heading: "#1a2332",
    label: "#5a7080",
    muted: "#8899a6",
    teal: "#2a7d6e",
    green: "#48a472",
    red: "#d94f4f",
    border: "#d1dbe2",
};

function drawSectionTitle(doc, text) {
    doc.moveDown(0.8);
    const startX = doc.page.margins.left;
    doc
        .fontSize(13)
        .fillColor(COLORS.heading)
        .font("Helvetica-Bold")
        .text(text.toUpperCase(), startX, doc.y, { characterSpacing: 0.5 });
    doc
        .moveTo(startX, doc.y + 4)
        .lineTo(doc.page.width - doc.page.margins.right, doc.y + 4)
        .strokeColor(COLORS.border)
        .lineWidth(1)
        .stroke();
    doc.moveDown(0.6);
    doc.x = startX;
}

function drawKeyValueRow(doc, label, value, valueColor) {
    const startY = doc.y;
    doc
        .fontSize(10)
        .font("Helvetica")
        .fillColor(COLORS.label)
        .text(label, doc.x, startY, { continued: false });
    doc
        .fontSize(11)
        .font("Helvetica-Bold")
        .fillColor(valueColor || COLORS.heading)
        .text(value, doc.x, startY + 13);
    doc.moveDown(0.6);
}

/**
 * Writes a full prompt analysis report into an existing PDFDocument.
 * @param {PDFKit.PDFDocument} doc
 * @param {{ prompt: object, versions: object[], suggestions: object[] }} data
 */
function generatePromptReport(doc, { prompt, versions, suggestions }) {
    const sortedAsc = [...versions].sort((a, b) => a.versionNumber - b.versionNumber);
    const latest = sortedAsc[sortedAsc.length - 1];
    const first = sortedAsc[0];

    // --- Header ---
    doc
        .fontSize(20)
        .font("Helvetica-Bold")
        .fillColor(COLORS.heading)
        .text("PromptLab — Prompt Report");
    doc
        .fontSize(11)
        .font("Helvetica")
        .fillColor(COLORS.muted)
        .text(`Generated ${new Date().toLocaleString()}`);
    doc.moveDown(1);

    doc
        .fontSize(16)
        .font("Helvetica-Bold")
        .fillColor(COLORS.teal)
        .text(prompt.title);
    doc
        .fontSize(10)
        .font("Helvetica")
        .fillColor(COLORS.muted)
        .text(`Category: ${prompt.category || "general"}`);

    // --- Summary stats ---
    drawSectionTitle(doc, "Summary");

    const totalDelta = latest.tokenCount - first.tokenCount;
    const deltaColor = totalDelta > 0 ? COLORS.red : totalDelta < 0 ? COLORS.green : COLORS.heading;

    const colWidth = (doc.page.width - doc.page.margins.left - doc.page.margins.right) / 3;
    const summaryStartY = doc.y;

    doc.text("", doc.x, summaryStartY); // anchor
    let colX = doc.page.margins.left;

    [
        ["Total Versions", `${versions.length}`],
        ["Current Tokens", `${latest.tokenCount.toLocaleString()}`],
        ["Change Since v1", `${totalDelta > 0 ? "+" : ""}${totalDelta}`, deltaColor],
    ].forEach(([label, value, color]) => {
        doc.fontSize(9).font("Helvetica").fillColor(COLORS.label).text(label, colX, summaryStartY, { width: colWidth });
        doc
            .fontSize(15)
            .font("Helvetica-Bold")
            .fillColor(color || COLORS.heading)
            .text(value, colX, summaryStartY + 13, { width: colWidth });
        colX += colWidth;
    });

    doc.y = summaryStartY + 40;
    doc.x = doc.page.margins.left;
    doc.moveDown(0.2);

    // --- Cost estimate table (current version, across models) ---
    drawSectionTitle(doc, "Estimated Cost — Current Version");

    const tableTop = doc.y;
    const col1 = doc.page.margins.left;
    const col2 = col1 + 220;
    const col3 = col2 + 140;

    doc.fontSize(9).font("Helvetica-Bold").fillColor(COLORS.label);
    doc.text("Model", col1, tableTop, { width: 210 });
    doc.text("Rate / 1M Tokens", col2, tableTop, { width: 130 });
    doc.text("Est. Cost", col3, tableTop, { width: 130 });
    doc.moveDown(0.4);
    doc
        .moveTo(col1, doc.y)
        .lineTo(doc.page.width - doc.page.margins.right, doc.y)
        .strokeColor(COLORS.border)
        .stroke();
    doc.moveDown(0.3);

    modelRates.forEach((model) => {
        const rowY = doc.y;
        const cost = (latest.tokenCount / 1_000_000) * model.ratePerMillion;
        doc.fontSize(10).font("Helvetica").fillColor(COLORS.heading);
        doc.text(model.label, col1, rowY, { width: 210 });
        doc.fillColor(COLORS.muted).text(`$${model.ratePerMillion.toFixed(2)}`, col2, rowY, { width: 130 });
        doc.fillColor(COLORS.heading).text(`$${cost.toFixed(6)}`, col3, rowY, { width: 130 });
        doc.moveDown(0.55);
    });
    doc.x = doc.page.margins.left;

    // --- Version history table ---
    drawSectionTitle(doc, "Version History");

    const vCol1 = doc.page.margins.left;
    const vCol2 = vCol1 + 80;
    const vCol3 = vCol2 + 130;
    const vCol4 = vCol3 + 110;

    const vHeaderY = doc.y;
    doc.fontSize(9).font("Helvetica-Bold").fillColor(COLORS.label);
    doc.text("Version", vCol1, vHeaderY, { width: 70 });
    doc.text("Date", vCol2, vHeaderY, { width: 120 });
    doc.text("Tokens", vCol3, vHeaderY, { width: 100 });
    doc.text("Change", vCol4, vHeaderY, { width: 100 });
    doc.moveDown(0.4);
    doc
        .moveTo(vCol1, doc.y)
        .lineTo(doc.page.width - doc.page.margins.right, doc.y)
        .strokeColor(COLORS.border)
        .stroke();
    doc.moveDown(0.3);

    sortedAsc.forEach((v, idx) => {
        if (doc.y > doc.page.height - doc.page.margins.bottom - 60) {
            doc.addPage();
        }
        const prev = idx > 0 ? sortedAsc[idx - 1] : null;
        const delta = prev ? v.tokenCount - prev.tokenCount : 0;
        const deltaText = prev ? `${delta > 0 ? "+" : ""}${delta}` : "—";
        const deltaTextColor = delta > 0 ? COLORS.red : delta < 0 ? COLORS.green : COLORS.muted;

        const rowY = doc.y;
        doc.fontSize(10).font("Helvetica-Bold").fillColor(COLORS.heading);
        doc.text(`v${v.versionNumber}`, vCol1, rowY, { width: 70 });
        doc.font("Helvetica").fillColor(COLORS.muted);
        doc.text(new Date(v.createdAt).toLocaleDateString(), vCol2, rowY, { width: 120 });
        doc.fillColor(COLORS.heading).text(`${v.tokenCount.toLocaleString()}`, vCol3, rowY, { width: 100 });
        doc.fillColor(deltaTextColor).text(deltaText, vCol4, rowY, { width: 100 });
        doc.moveDown(0.6);
    });
    doc.x = doc.page.margins.left;

    // --- Efficiency suggestions (current version) ---
    drawSectionTitle(doc, "Efficiency Suggestions — Current Version");

    if (!suggestions.length) {
        doc
            .fontSize(10)
            .font("Helvetica")
            .fillColor(COLORS.green)
            .text("No obvious inefficiencies detected in the current version.");
    } else {
        suggestions.forEach((s) => {
            if (doc.y > doc.page.height - doc.page.margins.bottom - 50) {
                doc.addPage();
            }
            const label =
                s.type === "filler"
                    ? `Filler phrase: "${s.phrase}"`
                    : s.type === "duplicate"
                    ? `Repeated instruction: "${s.phrase}"`
                    : s.phrase;

            doc.fontSize(10).font("Helvetica-Bold").fillColor(COLORS.heading).text(label);
            if (s.note) {
                doc.fontSize(9).font("Helvetica").fillColor(COLORS.muted).text(s.note);
            }
            if (s.tokensSaved) {
                doc
                    .fontSize(9)
                    .font("Helvetica")
                    .fillColor(COLORS.green)
                    .text(`Potential savings: ~${s.tokensSaved} tokens`);
            }
            doc.moveDown(0.5);
        });
    }

    // --- Footer disclaimer ---
    doc.moveDown(1);
    doc
        .fontSize(8)
        .font("Helvetica-Oblique")
        .fillColor(COLORS.muted)
        .text(
            "Token counts are an approximation using word/subword chunking — not the exact tokenizer of any specific model — meant for relative comparison, not billing precision."
        );
}

module.exports = { generatePromptReport };
