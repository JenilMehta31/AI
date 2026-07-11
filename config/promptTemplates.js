// Starter templates for the "New Prompt" form. Kept intentionally small and
// well-written rather than exhaustive — each one should be a genuinely good
// starting point, not just a category placeholder.
module.exports = [
    {
        id: "customer-support",
        label: "Customer Support Agent",
        category: "general",
        content:
            "You are a customer support agent for [company name]. Respond to customer messages in a friendly, concise tone. Always acknowledge the customer's issue before offering a solution. If you don't have enough information to resolve the issue, ask one clarifying question rather than guessing. Never make promises about refunds, timelines, or policy exceptions — escalate those to a human agent instead.",
    },
    {
        id: "code-reviewer",
        label: "Code Reviewer",
        category: "coding",
        content:
            "Review the following code for correctness, readability, and potential bugs. Point out any security issues, edge cases that aren't handled, and places where the logic could be simplified. Do not rewrite the entire file — give specific, line-referenced feedback and only show corrected code for the lines that need it.",
    },
    {
        id: "data-extractor",
        label: "Data Extractor (JSON)",
        category: "analysis",
        content:
            "Extract the following fields from the input text: name, date, amount, and category. Return the result as a single valid JSON object with exactly those four keys. If a field is not present in the text, set its value to null. Do not include any explanation or text outside the JSON object.",
    },
    {
        id: "content-summarizer",
        label: "Content Summarizer",
        category: "writing",
        content:
            "Summarize the following text in 3-5 sentences. Preserve the key facts and any numbers or dates mentioned. Write in a neutral, objective tone — do not add commentary or opinions that aren't in the original text.",
    },
    {
        id: "email-draft",
        label: "Email Draft Assistant",
        category: "writing",
        content:
            "Draft a professional email based on the following bullet points. Use a clear subject line, a brief greeting, 2-3 short paragraphs, and a direct call to action at the end. Match the tone to a business context — polite but not overly formal.",
    },
    {
        id: "sql-generator",
        label: "SQL Query Generator",
        category: "coding",
        content:
            "Given the following database schema and a plain-English request, write a single SQL query that fulfills it. Use standard SQL syntax. Include a one-line comment above the query explaining what it does. Do not modify data (no INSERT/UPDATE/DELETE) unless explicitly asked.",
    },
];
