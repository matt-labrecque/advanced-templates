import { Notice } from 'obsidian';

/** Logs `error` and tells the user which action failed. */
export function reportError(action: string, error: unknown): void {
	console.error(`Advanced Templates: ${action} failed`, error);
	const message = error instanceof Error ? error.message : String(error);
	new Notice(`${action} failed: ${message}`);
}
