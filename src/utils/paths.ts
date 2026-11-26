import { normalizePath } from 'obsidian';

/** Normalizes a folder setting; the vault root becomes an empty string. */
export function normalizeFolder(folder: string): string {
	const trimmed = folder.trim();
	if (!trimmed) return '';
	const normalized = normalizePath(trimmed);
	return normalized === '/' ? '' : normalized;
}

/** True when `path` is `folder` itself or lies anywhere beneath it. */
export function isInFolder(path: string, folder: string): boolean {
	const dir = normalizeFolder(folder);
	return dir === '' || path === dir || path.startsWith(`${dir}/`);
}

export function joinPath(folder: string, name: string): string {
	const dir = normalizeFolder(folder);
	return normalizePath(dir ? `${dir}/${name}` : name);
}

/** Basename of a vault path without its extension. */
export function basenameOf(path: string): string {
	const name = path.slice(path.lastIndexOf('/') + 1);
	const dot = name.lastIndexOf('.');
	return dot > 0 ? name.slice(0, dot) : name;
}

/** Removes characters Obsidian does not allow in file names or links. */
export function sanitizeFileName(name: string): string {
	return name
		.replace(/[\\/:*?"<>|#^[\]]/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();
}
