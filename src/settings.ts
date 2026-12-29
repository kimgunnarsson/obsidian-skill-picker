import { App, PluginSettingTab, Setting } from 'obsidian';
import type SkillPickerPlugin from './main';
import { parseFolders } from './prompt';
import { SKILLS_FOLDER, loadSkills } from './skills';

export interface SkillPickerSettings {
	excludedFolders: string[];
	/** Names of the skills that may run on notes in excluded folders. */
	allowedOnExcluded: string[];
	/** Names of the skills that run on their own, and are never given a note. */
	withoutNote: string[];
}

export const DEFAULT_SETTINGS: SkillPickerSettings = {
	excludedFolders: ['journal', 'private'],
	allowedOnExcluded: [],
	withoutNote: [],
};

type SkillList = 'allowedOnExcluded' | 'withoutNote';

export class SkillPickerSettingTab extends PluginSettingTab {
	constructor(
		app: App,
		private readonly plugin: SkillPickerPlugin,
	) {
		super(app, plugin);
	}

	display(): void {
		this.containerEl.empty();
		new Setting(this.containerEl)
			.setName('Excluded folders')
			.setDesc('Only the skills you allow below can run on notes in these folders. One folder per line.')
			.addTextArea((area) =>
				area
					.setValue(this.plugin.settings.excludedFolders.join('\n'))
					.onChange(async (value) => {
						this.plugin.settings.excludedFolders = parseFolders(value);
						await this.plugin.saveData(this.plugin.settings);
					}),
			);
		new Setting(this.containerEl)
			.setName('Allow on excluded folders')
			.setDesc('Turn on a skill to let it run on notes in the excluded folders.')
			.setHeading();
		void this.displaySkills(this.containerEl.createDiv(), 'allowedOnExcluded');
		new Setting(this.containerEl)
			.setName('Run without a note')
			.setDesc(
				'Turn on a skill that does not need a note. It can run with no note open, and no link is added.',
			)
			.setHeading();
		void this.displaySkills(this.containerEl.createDiv(), 'withoutNote');
	}

	/** Fills its own element, so a slow read cannot add to a page that was drawn again. */
	private async displaySkills(el: HTMLElement, list: SkillList): Promise<void> {
		const skills = await loadSkills(this.app);
		if (skills.length === 0) {
			el.createEl('p', { text: `No skills found in ${SKILLS_FOLDER}.` });
			return;
		}
		for (const { name } of skills) {
			new Setting(el).setName(`/${name}`).addToggle((toggle) =>
				toggle
					.setValue(this.plugin.settings[list].includes(name))
					.onChange(async (on) => {
						const others = this.plugin.settings[list].filter(
							(other) => other !== name,
						);
						this.plugin.settings[list] = on ? [...others, name] : others;
						await this.plugin.saveData(this.plugin.settings);
					}),
			);
		}
	}
}
