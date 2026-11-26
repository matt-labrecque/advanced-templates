import { App, FuzzySuggestModal, Modal, Setting } from 'obsidian';
import type { NoteType } from '../settings';

/** Menu entry for creating the note in the default new-note location. */
const DEFAULT_LOCATION = 'Other (default location)';

/** Asks which note type to create. Dismissing the menu creates nothing. */
export class NoteTypeModal extends FuzzySuggestModal<NoteType | null> {
	constructor(
		app: App,
		private readonly types: NoteType[],
		private readonly onChoose: (type: NoteType | null) => void,
	) {
		super(app);
		this.setPlaceholder(`What kind of note is this? ${types.map((t) => t.name).join(', ')}…`);
		this.emptyStateText = 'No matching note type';
	}

	getItems(): (NoteType | null)[] {
		return [...this.types, null];
	}

	getItemText(item: NoteType | null): string {
		return item ? item.name : DEFAULT_LOCATION;
	}

	onChooseItem(item: NoteType | null): void {
		this.onChoose(item);
	}
}

/** Prompts for a note title. */
export class TitleModal extends Modal {
	private title = '';

	constructor(
		app: App,
		heading: string,
		private readonly onSubmit: (title: string) => void,
	) {
		super(app);
		this.setTitle(heading);
	}

	onOpen(): void {
		const { contentEl } = this;
		new Setting(contentEl).setName('Title').addText((text) => {
			text.setPlaceholder('Untitled').onChange((value) => (this.title = value));
			text.inputEl.addEventListener('keydown', (evt: KeyboardEvent) => {
				if (evt.key === 'Enter' && !evt.isComposing) {
					evt.preventDefault();
					this.submit();
				}
			});
			window.setTimeout(() => text.inputEl.focus(), 0);
		});
		new Setting(contentEl).addButton((button) =>
			button
				.setButtonText('Create')
				.setCta()
				.onClick(() => this.submit()),
		);
	}

	onClose(): void {
		this.contentEl.empty();
	}

	private submit(): void {
		this.close();
		this.onSubmit(this.title);
	}
}
