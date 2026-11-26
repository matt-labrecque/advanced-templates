import { moment } from 'obsidian';
import { toTitleCase } from '../utils/title-case';

export interface TemplateContext {
	/** Note title without the ID prefix, as typed by the user. */
	title: string;
	id: string;
	/** Vault-relative folder path of the note; empty for the vault root. */
	folder: string;
	/** Note type name, or empty when none applies. */
	type: string;
	/** Creation time in epoch milliseconds. */
	now: number;
	dateFormat: string;
	timeFormat: string;
}

export interface RenderedTemplate {
	content: string;
	/** Offset of the first {{cursor}} in `content`, or null when absent. */
	cursor: number | null;
}

/** {{name}}, {{name:arg}}, {{date+7d}}, {{date-1M:YYYY-MM}} */
const TOKEN = /\{\{\s*([A-Za-z]+)\s*(?:([+-])\s*(\d+)\s*([yQMwdhms]))?\s*(?::([^}]*?))?\s*\}\}/g;

const OFFSET_UNITS = {
	y: 'years',
	Q: 'quarters',
	M: 'months',
	w: 'weeks',
	d: 'days',
	h: 'hours',
	m: 'minutes',
	s: 'seconds',
} as const;

type OffsetUnit = keyof typeof OFFSET_UNITS;

/** Turns hyphens used as word separators ("my-note-title") into spaces. */
function dehyphenate(title: string): string {
	return title.replace(/-+/g, ' ').replace(/\s+/g, ' ').trim();
}

const TITLE_TRANSFORMS: Record<string, (title: string) => string> = {
	'': (title) => toTitleCase(dehyphenate(title)),
	raw: (title) => title,
	lower: (title) => dehyphenate(title).toLowerCase(),
	upper: (title) => dehyphenate(title).toUpperCase(),
	sentence: (title) => {
		const text = dehyphenate(title);
		return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
	},
};

interface Token {
	name: string;
	offset: { amount: number; unit: OffsetUnit } | null;
	arg: string;
}

/** Returns the replacement text for `token`, or null to leave it untouched. */
function resolveToken(token: Token, ctx: TemplateContext): string | null {
	const name = token.name.toLowerCase();
	if (name === 'date' || name === 'time') {
		const time = moment(ctx.now);
		if (token.offset) time.add(token.offset.amount, OFFSET_UNITS[token.offset.unit]);
		const fallback = name === 'date' ? ctx.dateFormat : ctx.timeFormat;
		return time.format(token.arg || fallback);
	}
	if (token.offset) return null;
	switch (name) {
		case 'title':
			return TITLE_TRANSFORMS[token.arg.toLowerCase()]?.(ctx.title) ?? null;
		case 'id':
			return ctx.id;
		case 'folder':
			return ctx.folder.split('/').pop() ?? '';
		case 'type':
			return ctx.type;
		default:
			return null;
	}
}

/**
 * Replaces template tokens with values from `ctx`. Unknown tokens are kept verbatim,
 * and every {{cursor}} is removed, recording where the first one was.
 */
export function renderTemplate(template: string, ctx: TemplateContext): RenderedTemplate {
	let content = '';
	let cursor: number | null = null;
	let last = 0;

	for (const match of template.matchAll(TOKEN)) {
		const [raw, name = '', sign, amount, unit, arg = ''] = match;
		const start = match.index ?? 0;
		content += template.slice(last, start);
		last = start + raw.length;

		if (name.toLowerCase() === 'cursor' && !sign && !arg) {
			cursor ??= content.length;
			continue;
		}
		const offset =
			sign && amount && unit
				? { amount: Number(sign + amount), unit: unit as OffsetUnit }
				: null;
		content += resolveToken({ name, offset, arg: arg.trim() }, ctx) ?? raw;
	}

	content += template.slice(last);
	return { content, cursor };
}
