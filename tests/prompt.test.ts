import { describe, expect, it } from 'vitest';
import { buildPrompt, deepLink, isExcluded, noteLink, parseFolders } from '../src/prompt';

describe('isExcluded', () => {
	const folders = ['journal', 'private'];
	it('covers the folder and everything below it, in any case', () => {
		expect(isExcluded('journal/2026-12-28.md', folders)).toBe(true);
		expect(isExcluded('Private/a/b.md', folders)).toBe(true);
	});
	it('leaves other notes alone', () => {
		expect(isExcluded('journal.md', folders)).toBe(false);
		expect(isExcluded('journal-ideas/a.md', folders)).toBe(false);
		expect(isExcluded('notes/journal/a.md', folders)).toBe(false);
	});
});

it('parses folders without slashes and blank lines', () => {
	expect(parseFolders(' /journal/ \n\nnotes/internal/\n')).toEqual(['journal', 'notes/internal']);
	expect(parseFolders('')).toEqual([]);
});

it('links with the name when a link can hold it', () => {
	expect(noteLink('organisation-saab', 'SAAB')).toBe('[[organisation-saab|SAAB]]');
	expect(noteLink('My thought')).toBe('[[My thought]]');
	expect(noteLink('a', 'b | c')).toBe('[[a]]');
});

it('never holds a character that sends or edits the prompt', () => {
	expect(buildPrompt('lint-vault', '[[a|b\r\n\u001b[Ac]]')).toBe('/lint-vault [[a|b [Ac]] ');
});

it('leaves the link out for a skill that runs without a note', () => {
	expect(buildPrompt('lint-vault')).toBe('/lint-vault ');
});

it('encodes the deep link', () => {
	expect(deepLink('/my vault', '/lint-vault [[Å & b]] ')).toBe(
		'claude-cli://open?cwd=%2Fmy%20vault&q=%2Flint-vault%20%5B%5B%C3%85%20%26%20b%5D%5D',
	);
});
