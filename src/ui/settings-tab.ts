import { App, PluginSettingTab, Setting } from 'obsidian';
import type AdvancedTemplatesPlugin from '../main';
import { normalizeFolder } from '../utils/paths';
import { FolderSuggest, TemplateSuggest } from './path-suggest';

const VARIABLES_HELP =
	'Variables: {{title}} (Title Case; also :raw, :lower, :upper, :sentence), ' +
	'{{date}}, {{date:YYYY-MM-DD}}, {{date+7d}}, {{time}}, {{id}}, {{folder}}, {{type}}, {{cursor}}.';

export class AdvancedTemplatesSettingTab extends PluginSettingTab {
	constructor(
		app: App,
		private readonly plugin: AdvancedTemplatesPlugin,
	) {
		super(app, plugin);
	}

	display(): void {
		const { containerEl } = this;
		const settings = this.plugin.settings;
		containerEl.empty();

		new Setting(containerEl).setName('Timestamp prefix').setHeading();
		new Setting(containerEl)
			.setName('Prefix new notes with an ID')
			.setDesc('Names new notes like 202611252231-title, using the creation time.')
			.addToggle((toggle) =>
				toggle.setValue(settings.addIdPrefix).onChange(async (value) => {
					settings.addIdPrefix = value;
					await this.plugin.saveSettings();
				}),
			);
		new Setting(containerEl)
			.setName('Keep the ID when renaming')
			.setDesc('Re-adds the ID if a rename removes it.')
			.addToggle((toggle) =>
				toggle.setValue(settings.keepIdOnRename).onChange(async (value) => {
					settings.keepIdOnRename = value;
					await this.plugin.saveSettings();
				}),
			);

		new Setting(containerEl).setName('Note types').setHeading();
		new Setting(containerEl)
			.setName('Ask for the note type')
			.setDesc('Before asking for a title, ask which note type to create.')
			.addToggle((toggle) =>
				toggle.setValue(settings.askNoteType).onChange(async (value) => {
					settings.askNoteType = value;
					await this.plugin.saveSettings();
				}),
			);
		new Setting(containerEl)
			.setName('Apply folder templates to other new notes')
			.setDesc(
				'Fills empty notes created any other way (core new note, links) with the template of their folder.',
			)
			.addToggle((toggle) =>
				toggle.setValue(settings.applyTemplatesToOtherNotes).onChange(async (value) => {
					settings.applyTemplatesToOtherNotes = value;
					await this.plugin.saveSettings();
				}),
			);
		const typesEl = containerEl.createDiv();
		this.renderNoteTypes(typesEl);

		new Setting(containerEl).setName('Templates').setHeading().setDesc(VARIABLES_HELP);
		new Setting(containerEl)
			.setName('Template folder')
			.setDesc('Notes in this folder are never renamed or filled in automatically.')
			.addText((text) => {
				text.setPlaceholder('Templates')
					.setValue(settings.templatesFolder)
					.onChange(async (value) => {
						settings.templatesFolder = normalizeFolder(value);
						await this.plugin.saveSettings();
					});
				new FolderSuggest(this.app, text.inputEl, async (path) => {
					settings.templatesFolder = path;
					await this.plugin.saveSettings();
				});
			});
		this.addFormatSetting('Date format', 'Default format of {{date}}.', 'dateFormat');
		this.addFormatSetting('Time format', 'Default format of {{time}}.', 'timeFormat');

		new Setting(containerEl).setName('Frontmatter').setHeading();
		new Setting(containerEl)
			.setName('Add a creation date')
			.setDesc('Adds the creation date to the frontmatter of every new note, with or without a template.')
			.addToggle((toggle) =>
				toggle.setValue(settings.addCreatedProperty).onChange(async (value) => {
					settings.addCreatedProperty = value;
					await this.plugin.saveSettings();
				}),
			);
		new Setting(containerEl)
			.setName('Creation date property')
			.setDesc('Frontmatter property that holds the creation date.')
			.addText((text) =>
				text
					.setValue(settings.createdProperty)
					.onChange(async (value) => {
						settings.createdProperty = value.trim();
						await this.plugin.saveSettings();
					}),
			);
		this.addFormatSetting('Creation date format', 'Moment.js format of the creation date.', 'createdFormat');
	}

	private addFormatSetting(
		name: string,
		desc: string,
		key: 'dateFormat' | 'timeFormat' | 'createdFormat',
	): void {
		const settings = this.plugin.settings;
		new Setting(this.containerEl)
			.setName(name)
			.setDesc(desc)
			.addMomentFormat((format) =>
				format
					.setDefaultFormat(settings[key])
					.setValue(settings[key])
					.onChange(async (value) => {
						settings[key] = value || settings[key];
						await this.plugin.saveSettings();
					}),
			);
	}

	/** Renders the editable note type list into `el`, re-rendering only that list on changes. */
	private renderNoteTypes(el: HTMLElement): void {
		el.empty();
		const settings = this.plugin.settings;

		settings.noteTypes.forEach((type, index) => {
			new Setting(el)
				.setName(`Type ${index + 1}`)
				.addText((text) =>
					text
						.setPlaceholder('Name')
						.setValue(type.name)
						.onChange(async (value) => {
							type.name = value.trim();
							await this.plugin.saveSettings();
						}),
				)
				.addToggle((toggle) =>
					toggle
						.setTooltip('Show in the new note menu')
						.setValue(type.showInMenu)
						.onChange(async (value) => {
							type.showInMenu = value;
							await this.plugin.saveSettings();
						}),
				)
				.addExtraButton((button) =>
					button
						.setIcon('trash')
						.setTooltip('Remove note type')
						.onClick(async () => {
							settings.noteTypes.splice(index, 1);
							await this.plugin.saveSettings();
							this.renderNoteTypes(el);
						}),
				);
			new Setting(el)
				.setClass('advanced-templates-nested')
				.setName('Folder')
				.setDesc('Notes created in this folder or its subfolders use this type.')
				.addText((text) => {
					text.setPlaceholder('Vault root')
						.setValue(type.folder)
						.onChange(async (value) => {
							type.folder = normalizeFolder(value);
							await this.plugin.saveSettings();
						});
					new FolderSuggest(this.app, text.inputEl, async (path) => {
						type.folder = path;
						await this.plugin.saveSettings();
					});
				});
			new Setting(el)
				.setClass('advanced-templates-nested')
				.setName('Template')
				.addText((text) => {
					text.setPlaceholder('No template')
						.setValue(type.template)
						.onChange(async (value) => {
							type.template = value.trim();
							await this.plugin.saveSettings();
						});
					new TemplateSuggest(
						this.app,
						text.inputEl,
						() => normalizeFolder(settings.templatesFolder),
						async (path) => {
							type.template = path;
							await this.plugin.saveSettings();
						},
					);
				});
		});

		new Setting(el).addButton((button) =>
			button.setButtonText('Add note type').onClick(async () => {
				settings.noteTypes.push({ name: '', folder: '', template: '', showInMenu: true });
				await this.plugin.saveSettings();
				this.renderNoteTypes(el);
			}),
		);
	}
}
