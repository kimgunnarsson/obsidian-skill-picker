import { App, FuzzyMatch, FuzzySuggestModal } from 'obsidian';
import type { Skill } from './skills';

export class SkillPicker extends FuzzySuggestModal<Skill> {
	constructor(
		app: App,
		private readonly skills: Skill[],
		private readonly onPick: (skill: Skill) => void,
	) {
		super(app);
		this.setPlaceholder('Pick a skill to run on this note');
	}

	getItems(): Skill[] {
		return this.skills;
	}

	getItemText(skill: Skill): string {
		return `${skill.name} ${skill.description}`;
	}

	renderSuggestion({ item }: FuzzyMatch<Skill>, el: HTMLElement): void {
		const title = el.createDiv({ text: `/${item.name}` });
		if (item.argumentHint) {
			title.createSpan({ cls: 'skill-picker-hint', text: item.argumentHint });
		}
		el.createDiv({ cls: 'skill-picker-description', text: item.description });
	}

	onChooseItem(skill: Skill): void {
		this.onPick(skill);
	}
}
