import { App, FileSystemAdapter, Notice } from 'obsidian';
import { deepLink } from './prompt';

/** The part of the Claude Sidebar plugin used here. It is not a public API, so check before calling. */
interface ClaudeSidebar {
	sendTextToTerminal?: (text: string) => Promise<boolean>;
}

interface AppWithPlugins extends App {
	plugins?: { plugins?: Record<string, unknown> };
}

/** Types the prompt into the sidebar session, or opens a terminal with it. Never presses Enter. */
export async function sendPrompt(app: App, prompt: string): Promise<void> {
	if (await sendToSidebar(app, prompt)) return;

	const { adapter } = app.vault;
	if (!(adapter instanceof FileSystemAdapter)) {
		new Notice('This vault has no folder on disk to open a session in.');
		return;
	}
	new Notice('No sidebar session available. Opening a terminal instead.');
	window.open(deepLink(adapter.getBasePath(), prompt));
}

async function sendToSidebar(app: App, prompt: string): Promise<boolean> {
	const sidebar = (app as AppWithPlugins).plugins?.plugins?.['claude-sidebar'] as
		| ClaudeSidebar
		| undefined;
	if (typeof sidebar?.sendTextToTerminal !== 'function') return false;
	try {
		return (await sidebar.sendTextToTerminal(prompt)) === true;
	} catch (error) {
		console.error('Skill Picker: Claude Sidebar did not take the prompt', error);
		return false;
	}
}
