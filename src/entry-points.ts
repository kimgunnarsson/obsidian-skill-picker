import { MarkdownView, Menu, Notice, TAbstractFile, TFile } from 'obsidian';
import type SkillPickerPlugin from './main';

const ICON = 'sparkles';
const LABEL = 'Run a skill on this note';

/** The ribbon button, the button in each note's header, and the entry in the right-click menus. */
export function registerEntryPoints(plugin: SkillPickerPlugin): void {
	const { workspace } = plugin.app;
	registerHeaderButtons(plugin);

	// The ribbon is always visible, so it can be selected with no note open.
	plugin.addRibbonIcon(ICON, LABEL, () => {
		const file = workspace.getActiveFile();
		if (file) void plugin.pickSkill(file);
		else new Notice('Open a note first.');
	});

	const addItem = (menu: Menu, file: TAbstractFile | null) => {
		if (!(file instanceof TFile) || !plugin.canRunOn(file)) return;
		menu.addItem((item) =>
			item
				.setTitle(LABEL)
				.setIcon(ICON)
				.onClick(() => void plugin.pickSkill(file)),
		);
	};
	// The file list, a tab, the note's own menu, and links to a note.
	plugin.registerEvent(workspace.on('file-menu', (menu, file) => addItem(menu, file)));
	// The text of the note.
	plugin.registerEvent(workspace.on('editor-menu', (menu, _, view) => addItem(menu, view.file)));
}

function registerHeaderButtons(plugin: SkillPickerPlugin): void {
	const { workspace } = plugin.app;
	const buttons = new Map<MarkdownView, HTMLElement>();

	const update = () => {
		const open = new Set<MarkdownView>();
		for (const { view } of workspace.getLeavesOfType('markdown')) {
			// A tab that has not been shown yet has a placeholder for a view.
			if (!(view instanceof MarkdownView)) continue;
			open.add(view);
			if (buttons.has(view)) continue;
			// A view is reused for other notes, so look up its file on click.
			const button = view.addAction(ICON, LABEL, () => {
				if (view.file) void plugin.pickSkill(view.file);
			});
			buttons.set(view, button);
		}
		for (const view of buttons.keys()) {
			if (!open.has(view)) buttons.delete(view);
		}
	};

	workspace.onLayoutReady(update);
	plugin.registerEvent(workspace.on('layout-change', update));
	plugin.registerEvent(workspace.on('active-leaf-change', update));
	plugin.register(() => {
		for (const button of buttons.values()) button.remove();
		buttons.clear();
	});
}
