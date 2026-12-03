// Small checks run before sending a form, so the person gets a clear message
// instead of the server's "Validation failed". They match the server's rules.

// Returns an error message, or '' if the text is fine.
export function checkText(value: string, label: string, max: number): string {
    const trimmed = value.trim();
    if (trimmed === '') return `${label} is required.`;
    if (trimmed.length > max) return `${label} must be ${max} characters or fewer.`;
    return '';
}

// A whole number in [min, max]. Returns the number, or null if the text isn't one.
export function parseWholeNumber(text: string, min: number, max = Number.MAX_SAFE_INTEGER): number | null {
    const trimmed = text.trim();
    if (!/^\d+$/.test(trimmed)) return null;
    const n = Number(trimmed);
    return n >= min && n <= max ? n : null;
}

// A weight in lb: blank means 0, otherwise a number 0 or more (decimals allowed, like 22.5).
export function parseWeight(text: string): number | null {
    const trimmed = text.trim();
    if (trimmed === '') return 0;
    if (!/^\d+(\.\d+)?$/.test(trimmed)) return null;
    return Number(trimmed);
}
