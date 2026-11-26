import type AdvancedTemplatesPlugin from '../main';
import type { NoteType } from '../settings';
import { NoteTypeModal, TitleModal } from '../ui/new-note-modals';
import { reportError } from '../utils/report-error';

export function registerCommands(plugin: AdvancedTemplatesPlugin): void {
	plugin.addCommand({
		id: 'create-new-note',
		name: 'Create new note',
		callback: () => openNewNoteFlow(plugin),
	});

	plugin.addCommand({
		id: 'add-id-to-current-note',
		name: 'Add ID to current note',
		checkCallback: (checking) => {
			const file = plugin.app.workspace.getActiveFile();
			if (!file || file.extension !== 'md' || plugin.notes.hasId(file)) return false;
			if (!checking) plugin.notes.addId(file).catch((e) => reportError('Adding ID', e));
			return true;
		},
	});
}

/** Asks for the note type (when enabled) and then the title, and creates the note. */
function openNewNoteFlow(plugin: AdvancedTemplatesPlugin): void {
	const askTitle = (type: NoteType | null) => {
		const heading = type ? `New ${type.name} note` : 'New note';
		new TitleModal(plugin.app, heading, (title) => {
			plugin.notes.createNote(type, title).catch((e) => reportError('Creating note', e));
		}).open();
	};

	const menuTypes = plugin.settings.noteTypes.filter((type) => type.showInMenu && type.name);
	if (plugin.settings.askNoteType && menuTypes.length > 0) {
		new NoteTypeModal(plugin.app, menuTypes, askTitle).open();
	} else {
		askTitle(null);
	}
}
