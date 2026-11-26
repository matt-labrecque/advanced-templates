/** A note type links a folder to a template and optionally appears in the new-note menu. */
export interface NoteType {
	/** Label shown in the new-note menu, e.g. "Inbox". */
	name: string;
	/** Vault-relative folder path. Empty string means the vault root. */
	folder: string;
	/** Vault-relative path to a Markdown template. Empty string means no template. */
	template: string;
	/** Offer this type in the "Create new note" menu. */
	showInMenu: boolean;
}

export interface AdvancedTemplatesSettings {
	/** Prefix every new note with a YYYYMMDDHHmm ID. */
	addIdPrefix: boolean;
	/** Re-apply a note's ID when a rename drops it. */
	keepIdOnRename: boolean;
	/** Folder holding templates; notes inside it are never auto-processed. */
	templatesFolder: string;
	noteTypes: NoteType[];
	/** Ask which note type to create in the "Create new note" command. */
	askNoteType: boolean;
	/** Apply folder templates to empty notes created outside the plugin's command. */
	applyTemplatesToOtherNotes: boolean;
	/** Add a creation date property to the frontmatter of every new note. */
	addCreatedProperty: boolean;
	createdProperty: string;
	createdFormat: string;
	/** Default moment format for {{date}}. */
	dateFormat: string;
	/** Default moment format for {{time}}. */
	timeFormat: string;
}

export const DEFAULT_SETTINGS: AdvancedTemplatesSettings = {
	addIdPrefix: true,
	keepIdOnRename: true,
	templatesFolder: 'Templates',
	noteTypes: [
		{ name: 'Inbox', folder: 'Inbox', template: '', showInMenu: true },
		{ name: 'Input', folder: 'Input', template: '', showInMenu: true },
		{ name: 'Output', folder: 'Output', template: '', showInMenu: true },
	],
	askNoteType: true,
	applyTemplatesToOtherNotes: true,
	addCreatedProperty: true,
	createdProperty: 'created',
	createdFormat: 'YYYY-MM-DD',
	dateFormat: 'YYYY-MM-DD',
	timeFormat: 'HH:mm',
};
