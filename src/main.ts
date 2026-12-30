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
			name: 'Run a skill',
			callback: () => void this.pickSkill(this.app.workspace.getActiveFile()),
		});
		registerEntryPoints(this);
	}

	/** Whether any skill may be given the note. */
	canRunOn(file: TFile): boolean {
		const { allowedOnExcluded, hidden } = this.settings;
		return !this.isExcluded(file) || allowedOnExcluded.some((name) => !hidden.includes(name));
	}

	private isExcluded(file: TFile): boolean {
		return isExcluded(file.path, this.settings.excludedFolders);
	}

	/** Without a note, only the skills that do not need one are listed. */
	async pickSkill(file: TFile | null): Promise<void> {
		const skills = await loadSkills(this.app);
		if (skills.length === 0) {
			new Notice(`No skills found in ${SKILLS_FOLDER}.`);
			return;
		}
		const { allowedOnExcluded, withoutNote, hidden } = this.settings;
		const included = skills.filter(({ name }) => !hidden.includes(name));
		if (included.length === 0) {
			new Notice('No skills are included. Turn one on in the settings.');
			return;
		}
		const allowed = included.filter(({ name }) => {
			if (withoutNote.includes(name)) return true;
			return file !== null && (!this.isExcluded(file) || allowedOnExcluded.includes(name));
		});
		if (allowed.length === 0) {
			new Notice(
				file
					? 'This note is in an excluded folder, and no skill is allowed there.'
					: 'Open a note first, or turn off “Requires note” for a skill in the settings.',
			);
			return;
		}
		const placeholder = file ? 'Pick a skill to run on this note' : 'Pick a skill to run';
		new SkillPicker(this.app, allowed, placeholder, ({ name }) => {
			const link = file && !withoutNote.includes(name) ? this.linkTo(file) : undefined;
			void sendPrompt(this.app, buildPrompt(name, link));
		}).open();
	}

	private linkTo(file: TFile): string {
		const { metadataCache } = this.app;
		const aliases = parseFrontMatterAliases(metadataCache.getFileCache(file)?.frontmatter);
		return noteLink(metadataCache.fileToLinktext(file, ''), aliases?.[0]);
	}
}
