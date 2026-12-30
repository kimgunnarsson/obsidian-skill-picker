# Skill Picker

An Obsidian plugin that runs a [Claude Code](https://code.claude.com) skill on the note you have open.

Choose **Run a skill** and pick one. You find it in four places:

- the sparkles button in the ribbon, on the left edge of the window
- the sparkles button at the top right of a note
- the right-click menu of a note, in the text, the file list, a tab or a link
- the command palette, where you can also give it a hotkey

The plugin types it into your Claude session with a link to the note, for example:

```
/challenge-idea [[My thought]]
```

Skills that don't need a note can run without one, see [Settings](#settings).

It never presses Enter. You can add to the text first, and you decide when it is sent.

## Where the text goes

1. Into the most recently used session in [Claude Sidebar](https://github.com/derek-larson14), if that plugin is enabled. If it has no session open, it starts one.
2. Otherwise into a new terminal window, through a `claude-cli://` link. Claude Code registers that link type the first time you send a prompt in an interactive session.

Claude Sidebar has no public API. The plugin calls its `sendTextToTerminal` function, and uses the terminal if that function is missing or fails.

## Which skills are listed

Those in `.claude/skills` in the vault. The folder is read each time, so a new skill shows up by itself. Skills with `user-invocable: false` are left out, and so are personal skills and skills from Claude Code plugins.

## Settings

**Excluded folders**: skills cannot run on notes in these folders unless you allow it. The default is `journal` and `private`.

**Skills**: one list with three switches for each skill. A dash means that a switch has no effect because of another one.

- **Include**: on by default. Turn it off and the skill is never shown in the picker.
- **Requires note**: on by default. Turn it off for a skill that works on its own. It can then run with no note open, from the ribbon or the command palette, and is typed without a link even when a note is open.
- **Allow in excluded folders**: off by default. Turn it on to let the skill run on notes in the excluded folders. On such a note, the picker lists only these skills and those that do not require a note.

## Privacy

The plugin makes no network requests. It passes on the skill's name and, unless the skill runs without a note, a link with the note's file name and first alias, not the note's text. What Claude reads after that is up to the skill and your Claude Code permissions.

## Development

```bash
npm install
npm run build
npm run lint
npm test
```

To install by hand, copy `main.js`, `manifest.json` and `styles.css` to `.obsidian/plugins/skill-picker/` in the vault.
