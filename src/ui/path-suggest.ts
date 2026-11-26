import { AbstractInputSuggest, App, TFile, TFolder } from 'obsidian';

/** Type-ahead for vault folders in a settings text field. */
export class FolderSuggest extends AbstractInputSuggest<TFolder> {
	constructor(
		app: App,
		inputEl: HTMLInputElement,
		private readonly onPick: (path: string) => Promise<void>,
	) {
		super(app, inputEl);
	}

	protected getSuggestions(query: string): TFolder[] {
		const lower = query.toLowerCase();
		return this.app.vault
			.getAllFolders(false)
			.filter((folder) => folder.path.toLowerCase().includes(lower));
	}

	renderSuggestion(folder: TFolder, el: HTMLElement): void {
		el.setText(folder.path);
	}

	selectSuggestion(folder: TFolder): void {
		this.setValue(folder.path);
		void this.onPick(folder.path);
		this.close();
	}
}

/** Type-ahead for Markdown files, preferring those inside `getFolder()`. */
export class TemplateSuggest extends AbstractInputSuggest<TFile> {
	constructor(
		app: App,
		inputEl: HTMLInputElement,
		private readonly getFolder: () => string,
		private readonly onPick: (path: string) => Promise<void>,
	) {
		super(app, inputEl);
	}

	protected getSuggestions(query: string): TFile[] {
		const lower = query.toLowerCase();
		const folder = this.getFolder();
		const prefix = folder ? `${folder}/` : '';
		const matches = this.app.vault
			.getMarkdownFiles()
			.filter((file) => file.path.toLowerCase().includes(lower));
		const inFolder = matches.filter((file) => file.path.startsWith(prefix));
		return inFolder.length > 0 ? inFolder : matches;
	}

	renderSuggestion(file: TFile, el: HTMLElement): void {
		el.setText(file.path);
	}

	selectSuggestion(file: TFile): void {
		this.setValue(file.path);
		void this.onPick(file.path);
		this.close();
	}
}
