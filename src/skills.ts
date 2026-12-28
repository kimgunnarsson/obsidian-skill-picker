import { App, getFrontMatterInfo, parseYaml } from 'obsidian';

export const SKILLS_FOLDER = '.claude/skills';

export interface Skill {
	name: string;
	description: string;
	argumentHint: string;
}

/** The skills in the vault's own `.claude/skills`, by name. Read on every use, so new ones show up. */
export async function loadSkills(app: App): Promise<Skill[]> {
	const { adapter } = app.vault;
	if (!(await adapter.exists(SKILLS_FOLDER))) return [];
	const { folders } = await adapter.list(SKILLS_FOLDER);
	const skills = await Promise.all(
		folders.map(async (folder) => {
			const file = `${folder}/SKILL.md`;
			if (!(await adapter.exists(file))) return null;
			return readSkill(folder.split('/').pop() ?? folder, await adapter.read(file));
		}),
	);
	return skills
		.filter((skill): skill is Skill => skill !== null)
		.sort((a, b) => a.name.localeCompare(b.name));
}

/** Null for a skill that only the model may run. The folder name is the command. */
function readSkill(name: string, content: string): Skill | null {
	const properties = readProperties(getFrontMatterInfo(content).frontmatter);
	if (String(properties['user-invocable']) === 'false') return null;
	return {
		name,
		description: text(properties['description']),
		argumentHint: text(properties['argument-hint']),
	};
}

function readProperties(yaml: string): Record<string, unknown> {
	try {
		return (parseYaml(yaml) ?? {}) as Record<string, unknown>;
	} catch {
		// Claude Code accepts an unquoted colon in a description; YAML does not.
		const properties: Record<string, unknown> = {};
		for (const line of yaml.split('\n')) {
			const match = /^([\w-]+):\s*(.*)$/.exec(line);
			if (match?.[1]) properties[match[1]] = match[2];
		}
		return properties;
	}
}

function text(value: unknown): string {
	return typeof value === 'string' ? value : '';
}
