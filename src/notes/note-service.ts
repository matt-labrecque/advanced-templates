import {
	App,
	getFrontMatterInfo,
	MarkdownView,
	moment,
	Notice,
	TAbstractFile,
	TFile,
} from 'obsidian';
import type { AdvancedTemplatesSettings, NoteType } from '../settings';
import { renderTemplate, RenderedTemplate } from '../template/engine';
import {
	generateUniqueId,
	getIdPrefix,
	stripIdPrefix,
	withIdPrefix,
} from '../utils/note-id';
import {
	basenameOf,
	isInFolder,
	joinPath,
	normalizeFolder,
	sanitizeFileName,
} from '../utils/paths';

const DEFAULT_TITLE = 'Untitled';

/** Creates notes and applies IDs, templates, and frontmatter dates to new notes. */
export class NoteService {
	/** Paths being created by `createNote`, which handles its own setup. */
	private readonly ownCreations = new Set<string>();

	constructor(
		private readonly app: App,
		private readonly getSettings: () => AdvancedTemplatesSettings,
	) {}

	/** Creates a note of `type` (or in the default new-note folder when null) and opens it. */
	async createNote(type: NoteType | null, rawTitle: string): Promise<void> {
		const settings = this.getSettings();
		const title = rawTitle.trim() || DEFAULT_TITLE;
		const fileTitle = sanitizeFileName(title) || DEFAULT_TITLE;
		const activePath = this.app.workspace.getActiveFile()?.path ?? '';
		const folder = type
			? normalizeFolder(type.folder)
			: normalizeFolder(this.app.fileManager.getNewFileParent(activePath).path);
		const appliedType = type ?? this.findNoteType(folder);
		const now = Date.now();
		const id = generateUniqueId(now, this.takenIds());
		const basename = settings.addIdPrefix ? withIdPrefix(id, fileTitle) : fileTitle;

		const template = await this.loadTemplate(appliedType);
		const rendered: RenderedTemplate = template
			? renderTemplate(template, {
					title,
					id,
					folder,
					type: appliedType?.name ?? '',
					now,
					dateFormat: settings.dateFormat,
					timeFormat: settings.timeFormat,
				})
			: { content: '', cursor: null };

		await this.ensureFolder(folder);
		const path = this.availablePath(folder, basename);
		this.ownCreations.add(path);
		let file: TFile;
		try {
			file = await this.app.vault.create(path, rendered.content);
		} finally {
			this.ownCreations.delete(path);
		}

		const cursor = await this.addCreatedProperty(file, now, rendered);
		await this.app.workspace.getLeaf(false).openFile(file, { active: true });
		this.placeCursor(file, cursor);
	}

	/** Sets up an empty note created outside `createNote` (core new-note, link clicks, …). */
	async handleCreate(file: TAbstractFile): Promise<void> {
		if (!(file instanceof TFile) || file.extension !== 'md') return;
		if (this.ownCreations.has(file.path) || this.isTemplate(file.path)) return;
		// Non-empty files come from sync, imports, or other plugins; leave them alone.
		if (file.stat.size > 0) return;

		const settings = this.getSettings();
		const now = file.stat.ctime || Date.now();
		const existingId = getIdPrefix(file.basename);
		const id = existingId ?? generateUniqueId(now, this.takenIds());
		const folder = normalizeFolder(file.parent?.path ?? '');
		const type = settings.applyTemplatesToOtherNotes ? this.findNoteType(folder) : null;

		let rendered: RenderedTemplate = { content: '', cursor: null };
		const template = await this.loadTemplate(type);
		if (template) {
			rendered = renderTemplate(template, {
				title: stripIdPrefix(file.basename),
				id,
				folder,
				type: type?.name ?? '',
				now,
				dateFormat: settings.dateFormat,
				timeFormat: settings.timeFormat,
			});
			// Only fill the note if nothing was typed into it meanwhile.
			await this.app.vault.process(file, (data) => (data ? data : rendered.content));
		}
		const cursor = await this.addCreatedProperty(file, now, rendered);

		if (settings.addIdPrefix && !existingId) {
			const target = this.availablePath(folder, withIdPrefix(id, file.basename));
			await this.app.fileManager.renameFile(file, target);
		}
		this.placeCursor(file, cursor);
	}

	/** Restores the ID prefix when a rename removed it. */
	async handleRename(file: TAbstractFile, oldPath: string): Promise<void> {
		if (!this.getSettings().keepIdOnRename) return;
		if (!(file instanceof TFile) || file.extension !== 'md') return;
		if (this.isTemplate(file.path) || getIdPrefix(file.basename)) return;
		const oldId = getIdPrefix(basenameOf(oldPath));
		if (!oldId) return;

		const folder = normalizeFolder(file.parent?.path ?? '');
		const target = this.availablePath(folder, withIdPrefix(oldId, file.basename));
		await this.app.fileManager.renameFile(file, target);
	}

	/** Prefixes `file` with an ID based on its creation time. */
	async addId(file: TFile): Promise<void> {
		if (getIdPrefix(file.basename)) {
			new Notice('This note already has an ID.');
			return;
		}
		const id = generateUniqueId(file.stat.ctime, this.takenIds());
		const folder = normalizeFolder(file.parent?.path ?? '');
		await this.app.fileManager.renameFile(
			file,
			this.availablePath(folder, withIdPrefix(id, file.basename)),
		);
	}

	hasId(file: TFile): boolean {
		return getIdPrefix(file.basename) !== null;
	}

	/** The note type whose folder is the closest ancestor of `folder`. */
	findNoteType(folder: string): NoteType | null {
		let best: NoteType | null = null;
		let bestDepth = -1;
		for (const type of this.getSettings().noteTypes) {
			const typeFolder = normalizeFolder(type.folder);
			if (!isInFolder(folder, typeFolder)) continue;
			const depth = typeFolder ? typeFolder.split('/').length : 0;
			if (depth > bestDepth) {
				best = type;
				bestDepth = depth;
			}
		}
		return best;
	}

	private isTemplate(path: string): boolean {
		const folder = normalizeFolder(this.getSettings().templatesFolder);
		return folder !== '' && isInFolder(path, folder);
	}

	private async loadTemplate(type: NoteType | null): Promise<string | null> {
		const setting = type?.template.trim();
		if (!setting) return null;
		const path = joinPath('', setting);
		const file =
			this.app.vault.getFileByPath(path) ?? this.app.vault.getFileByPath(`${path}.md`);
		if (!file) {
			new Notice(`Template not found: ${setting}`);
			return null;
		}
		return this.app.vault.cachedRead(file);
	}

	/**
	 * Adds the creation date property when enabled and returns the cursor offset
	 * shifted by any text inserted ahead of it.
	 */
	private async addCreatedProperty(
		file: TFile,
		time: number,
		rendered: RenderedTemplate,
	): Promise<number | null> {
		const settings = this.getSettings();
		const property = settings.createdProperty.trim();
		if (!settings.addCreatedProperty || !property) return rendered.cursor;

		await this.app.fileManager.processFrontMatter(file, (frontmatter: Record<string, unknown>) => {
			if (frontmatter[property] == null || frontmatter[property] === '') {
				frontmatter[property] = moment(time).format(settings.createdFormat);
			}
		});
		if (rendered.cursor === null) return null;
		const after = await this.app.vault.read(file);
		const bodyStart = getFrontMatterInfo(rendered.content).contentStart;
		return rendered.cursor >= bodyStart
			? rendered.cursor + after.length - rendered.content.length
			: rendered.cursor;
	}

	private placeCursor(file: TFile, offset: number | null): void {
		if (offset === null) return;
		const view = this.app.workspace.getActiveViewOfType(MarkdownView);
		if (view?.file?.path !== file.path) return;
		view.editor.setCursor(view.editor.offsetToPos(offset));
		view.editor.focus();
	}

	private takenIds(): Set<string> {
		const ids = new Set<string>();
		for (const file of this.app.vault.getMarkdownFiles()) {
			const id = getIdPrefix(file.basename);
			if (id) ids.add(id);
		}
		return ids;
	}

	private availablePath(folder: string, basename: string): string {
		let path = joinPath(folder, `${basename}.md`);
		for (let n = 1; this.app.vault.getAbstractFileByPath(path); n++) {
			path = joinPath(folder, `${basename} ${n}.md`);
		}
		return path;
	}

	private async ensureFolder(folder: string): Promise<void> {
		if (!folder) return;
		let current = '';
		for (const segment of folder.split('/')) {
			current = current ? `${current}/${segment}` : segment;
			if (!this.app.vault.getAbstractFileByPath(current)) {
				await this.app.vault.createFolder(current);
			}
		}
	}
}
