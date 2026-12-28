import { App, PluginSettingTab, Setting } from 'obsidian';
import type SkillPickerPlugin from './main';
import { parseFolders } from './prompt';

export interface SkillPickerSettings {
	excludedFolders: string[];
}

export const DEFAULT_SETTINGS: SkillPickerSettings = {
	excludedFolders: ['journal', 'private'],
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
			.setDesc('Notes in these folders are never sent. One folder per line.')
			.addTextArea((area) =>
				area
					.setValue(this.plugin.settings.excludedFolders.join('\n'))
					.onChange(async (value) => {
						this.plugin.settings.excludedFolders = parseFolders(value);
						await this.plugin.saveData(this.plugin.settings);
					}),
			);
	}
}
