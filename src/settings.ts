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
	/** Names of the skills that are never shown in the picker. */
	hidden: string[];
}

export const DEFAULT_SETTINGS: SkillPickerSettings = {
	excludedFolders: ['journal', 'private'],
	allowedOnExcluded: [],
	withoutNote: [],
	hidden: [],
};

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
			.setDesc('Skills cannot run on notes in these folders unless you allow it below. One folder per line.')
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
				'Turn off “Include” to keep a skill out of the picker. Turn off “Requires note” for a skill that works on its own. It can then run with no note open, and is never given a link to one.',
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
		for (const text of ['Skill', 'Include', 'Requires note', 'Allow in excluded folders']) {
			header.createEl('th', { text, attr: { scope: 'col' } });
		}
		const body = table.createTBody();
		for (const { name } of skills) {
			const row = body.insertRow();
			row.createEl('th', { text: `/${name}`, attr: { scope: 'row' } });
			this.addSwitches(row, name);
		}
	}

	/** A switch that has no effect is shown as a dash. */
	private addSwitches(row: HTMLTableRowElement, name: string): void {
		const { settings } = this.plugin;
		const addSwitch = (value: boolean, onChange: (on: boolean) => void) => {
			const cell = row.insertCell();
			const toggle = new ToggleComponent(cell).setValue(value).onChange(async (on) => {
				onChange(on);
				update();
				await this.plugin.saveData(settings);
			});
			const dash = cell.createSpan({ cls: 'skill-picker-dash', text: '–' });
			return (used: boolean) => {
				toggle.toggleEl.toggle(used);
				dash.toggle(!used);
			};
		};
		addSwitch(!settings.hidden.includes(name), (on) => {
			settings.hidden = withName(settings.hidden, name, !on);
		});
		const useRequiresNote = addSwitch(!settings.withoutNote.includes(name), (on) => {
			settings.withoutNote = withName(settings.withoutNote, name, !on);
		});
		const useAllowExcluded = addSwitch(settings.allowedOnExcluded.includes(name), (on) => {
			settings.allowedOnExcluded = withName(settings.allowedOnExcluded, name, on);
		});
		const update = () => {
			const included = !settings.hidden.includes(name);
			useRequiresNote(included);
			// Without a note there is nothing to exclude.
			useAllowExcluded(included && !settings.withoutNote.includes(name));
		};
		update();
	}
}

/** The names with this one added or left out. */
function withName(names: string[], name: string, included: boolean): string[] {
	const others = names.filter((other) => other !== name);
	return included ? [...others, name] : others;
}
