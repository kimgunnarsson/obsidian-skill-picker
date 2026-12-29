import { Notice, Plugin, TFile, parseFrontMatterAliases } from 'obsidian';
import { registerEntryPoints } from './entry-points';
import { SkillPicker } from './picker';
import { buildPrompt, isExcluded, noteLink } from './prompt';
import { sendPrompt } from './session';
import { DEFAULT_SETTINGS, SkillPickerSettings, SkillPickerSettingTab } from './settings';
import { SKILLS_FOLDER, loadSkills } from './skills';

export default class SkillPickerPlugin extends Plugin {
	settings!: SkillPickerSettings;

	async onload() {
		this.settings = Object.assign(
			{},
			DEFAULT_SETTINGS,
			(await this.loadData()) as Partial<SkillPickerSettings> | null,
		);
		this.addSettingTab(new SkillPickerSettingTab(this.app, this));
		this.addCommand({
			id: 'run-skill',
			name: 'Run a skill on this note',
			checkCallback: (checking) => {
				const file = this.app.workspace.getActiveFile();
				if (!file) return false;
				if (!checking) void this.pickSkill(file);
				return true;
			},
		});
		registerEntryPoints(this);
	}

	/** Whether any skill may run on the note. */
	canRunOn(file: TFile): boolean {
		return !this.isExcluded(file) || this.settings.allowedOnExcluded.length > 0;
	}

	private isExcluded(file: TFile): boolean {
		return isExcluded(file.path, this.settings.excludedFolders);
	}

	async pickSkill(file: TFile): Promise<void> {
		const skills = await loadSkills(this.app);
		if (skills.length === 0) {
			new Notice(`No skills found in ${SKILLS_FOLDER}.`);
			return;
		}
		const { allowedOnExcluded } = this.settings;
		const allowed = this.isExcluded(file)
			? skills.filter(({ name }) => allowedOnExcluded.includes(name))
			: skills;
		if (allowed.length === 0) {
			new Notice('This note is in an excluded folder, and no skill is allowed there.');
			return;
		}
		new SkillPicker(this.app, allowed, (skill) => {
			void sendPrompt(this.app, buildPrompt(skill.name, this.linkTo(file)));
		}).open();
	}

	private linkTo(file: TFile): string {
		const { metadataCache } = this.app;
		const aliases = parseFrontMatterAliases(metadataCache.getFileCache(file)?.frontmatter);
		return noteLink(metadataCache.fileToLinktext(file, ''), aliases?.[0]);
	}
}
