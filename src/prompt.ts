// Text handling only, with no dependency on Obsidian, so that it can be tested.

/** Whether a vault path lies in one of the folders, or in a folder below it. */
export function isExcluded(path: string, folders: string[]): boolean {
	// macOS and Windows treat Journal/ and journal/ as the same folder.
	const target = path.toLowerCase();
	return folders.some((folder) => target.startsWith(folder.toLowerCase() + '/'));
}

/** One folder per line, without surrounding slashes or blank lines. */
export function parseFolders(text: string): string[] {
	return text
		.split('\n')
		.map((line) => line.trim().replace(/^\/+|\/+$/g, ''))
		.filter((line) => line !== '');
}

/** `[[note|Name]]`, or `[[note]]` when there is no name that a link can hold. */
export function noteLink(linktext: string, alias?: string): string {
	const name = alias?.trim();
	if (!name || name === linktext || /[[\]|]/.test(name)) return `[[${linktext}]]`;
	return `[[${linktext}|${name}]]`;
}

/**
 * The text to type into the session. It goes to a terminal, where a line break
 * would send it and an escape would act as a key, so control characters go.
 */
export function buildPrompt(skill: string, link?: string): string {
	const text = link ? `/${skill} ${link} ` : `/${skill} `;
	// eslint-disable-next-line no-control-regex -- control characters are what this removes
	return text.replace(/[\u0000-\u001f\u007f-\u009f]+/g, ' ');
}

export function deepLink(cwd: string, prompt: string): string {
	return `claude-cli://open?cwd=${encodeURIComponent(cwd)}&q=${encodeURIComponent(prompt.trim())}`;
}
