import { moment } from 'obsidian';

/** Moment format of a note ID, e.g. 202611252231. */
export const ID_FORMAT = 'YYYYMMDDHHmm';
const ID_PREFIX = /^(\d{12})-/;

export function getIdPrefix(basename: string): string | null {
	return ID_PREFIX.exec(basename)?.[1] ?? null;
}

export function stripIdPrefix(basename: string): string {
	return basename.replace(ID_PREFIX, '');
}

export function withIdPrefix(id: string, title: string): string {
	return `${id}-${title}`;
}

/**
 * Returns the ID for `time`, moving forward one minute at a time until the ID
 * is not in `taken`, so every note keeps a distinct ID.
 */
export function generateUniqueId(time: number, taken: ReadonlySet<string>): string {
	const m = moment(time).startOf('minute');
	let id = m.format(ID_FORMAT);
	while (taken.has(id)) {
		id = m.add(1, 'minute').format(ID_FORMAT);
	}
	return id;
}
