/** Escapes a string so it can be placed inside a regular expression literally. */
export const escapeRegExp = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Matches an accessible name that starts with `text`. Labels can carry a required marker or a hint after
 * the name, and some labels are prefixes of others ("Street Address" / "Additional Street Address"), so
 * the match is anchored at the start only.
 */
export const startsWith = (text: string): RegExp => new RegExp(`^${escapeRegExp(text)}`);

/**
 * Matches an element whose whole text is the given parts in order, with any whitespace between them.
 * Used for review rows, where a question and its answer are separate nodes with no separator.
 */
export const inOrder = (parts: string[]): RegExp => new RegExp(`^\\s*${parts.map(escapeRegExp).join('\\s*')}\\s*$`);
