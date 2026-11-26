/** Short words kept lowercase in Title Case unless first, last, or after a colon. */
const SMALL_WORDS: Record<string, true> = Object.fromEntries(
	[
		'a', 'an', 'and', 'as', 'at', 'but', 'by', 'en', 'for', 'if', 'in', 'nor',
		'of', 'on', 'or', 'per', 'the', 'to', 'v', 'vs', 'via',
	].map((word) => [word, true]),
);

/** Splits a word into leading punctuation, the word itself, and trailing punctuation. */
const WORD_PARTS = /^([^\p{L}\p{N}]*)(.*?)([^\p{L}\p{N}]*)$/u;

function capitalize(word: string): string {
	// Keep words the author capitalized deliberately: iPhone, NASA, McDonald.
	if (/\p{Lu}/u.test(word.slice(1))) return word;
	return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
}

/**
 * Converts text to Title Case: "the lord of the rings" → "The Lord of the Rings".
 * Hyphenated parts are capitalized individually ("self-driving" → "Self-Driving").
 */
export function toTitleCase(text: string): string {
	const tokens = text.split(/(\s+)/);
	const wordIndexes = tokens
		.map((token, index) => (token.trim() ? index : -1))
		.filter((index) => index >= 0);
	const first = wordIndexes[0];
	const last = wordIndexes[wordIndexes.length - 1];
	let afterColon = false;

	return tokens
		.map((token, index) => {
			if (!token.trim()) return token;
			const [, lead = '', core = '', trail = ''] = WORD_PARTS.exec(token) ?? [];
			const forceCapital = index === first || index === last || afterColon;
			afterColon = /[:.!?]$/.test(trail);
			if (!forceCapital && SMALL_WORDS[core.toLowerCase()]) {
				return lead + core.toLowerCase() + trail;
			}
			return lead + core.split('-').map(capitalize).join('-') + trail;
		})
		.join('');
}
