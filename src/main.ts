import { Plugin } from 'obsidian';
import { registerCommands } from './commands';
import { NoteService } from './notes/note-service';
import { AdvancedTemplatesSettings, DEFAULT_SETTINGS } from './settings';
import { AdvancedTemplatesSettingTab } from './ui/settings-tab';
import { reportError } from './utils/report-error';

export default class AdvancedTemplatesPlugin extends Plugin {
	settings!: AdvancedTemplatesSettings;
	notes!: NoteService;

	async onload() {
		await this.loadSettings();
		this.notes = new NoteService(this.app, () => this.settings);

		registerCommands(this);
		this.addSettingTab(new AdvancedTemplatesSettingTab(this.app, this));

		// The vault emits "create" for every existing file while loading; listen only afterwards.
		this.app.workspace.onLayoutReady(() => {
			this.registerEvent(
				this.app.vault.on('create', (file) => {
					this.notes.handleCreate(file).catch((e) => reportError('Setting up new note', e));
				}),
			);
			this.registerEvent(
				this.app.vault.on('rename', (file, oldPath) => {
					this.notes
						.handleRename(file, oldPath)
						.catch((e) => reportError('Keeping note ID', e));
				}),
			);
		});
	}

	async loadSettings() {
		const saved = (await this.loadData()) as Partial<AdvancedTemplatesSettings> | null;
		this.settings = { ...structuredClone(DEFAULT_SETTINGS), ...saved };
	}

	async saveSettings() {
		await this.saveData(this.settings);
	}
}
