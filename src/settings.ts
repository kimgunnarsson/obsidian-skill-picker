import { App, PluginSettingTab, Setting, ToggleComponent } from 'obsidian';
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
			.setName('Skills')
			.setDesc(
				'Excluded folders: the skill can run on notes in those folders. No note needed: the skill can run with no note open, and is never given a link.',
			)
			.setHeading();
		void this.displaySkills(this.containerEl.createDiv());
	}

	/** Fills its own element, so a slow read cannot add to a page that was drawn again. */
	private async displaySkills(el: HTMLElement): Promise<void> {
		const skills = await loadSkills(this.app);
		if (skills.length === 0) {
			el.createEl('p', { text: `No skills found in ${SKILLS_FOLDER}.` });
			return;
		}
		const table = el.createEl('table', { cls: 'skill-picker-table' });
		const header = table.createTHead().insertRow();
		for (const text of ['Skill', 'Excluded folders', 'No note needed']) {
			header.createEl('th', { text, attr: { scope: 'col' } });
		}
		const body = table.createTBody();
		for (const { name } of skills) {
			const row = body.insertRow();
			row.createEl('th', { text: `/${name}`, attr: { scope: 'row' } });
			const excluded = this.addSwitch(row.insertCell(), 'allowedOnExcluded', name);
			// Without a note there is nothing to exclude, so the first switch has no effect.
			excluded.setDisabled(this.plugin.settings.withoutNote.includes(name));
			this.addSwitch(row.insertCell(), 'withoutNote', name, (on) => excluded.setDisabled(on));
		}
	}

	private addSwitch(
		el: HTMLElement,
		list: SkillList,
		name: string,
		onSwitch?: (on: boolean) => void,
	): ToggleComponent {
		return new ToggleComponent(el)
			.setValue(this.plugin.settings[list].includes(name))
			.onChange(async (on) => {
				const others = this.plugin.settings[list].filter((other) => other !== name);
				this.plugin.settings[list] = on ? [...others, name] : others;
				onSwitch?.(on);
				await this.plugin.saveData(this.plugin.settings);
			});
	}
}
