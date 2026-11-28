# plugin-manager

A Claude Code plugin that lets Claude look after the plugins itself: it sees whether the
marketplaces and the installed plugins are current, updates them, installs new ones,
switches a plugin to another marketplace and reloads the plugins at the end of its turn –
only in marketplaces you approve, following the note you leave per marketplace.

Made for teams where installed plugins quietly fall behind.

## What Claude gets

| Tool | What it does |
| --- | --- |
| `status` | Marketplaces (source, last update, approved or not, your note) and plugins: installed version and commit, what the marketplace has, what **this session has loaded**, the same plugin in other marketplaces (which is active, which is newer), plugins not installed. Local files only; `refresh: true` fetches the approved marketplaces first. |
| `update` | One plugin, a marketplace's plugins, or all. Fetches the marketplaces concerned first. |
| `install` | Installs a plugin from an approved, already configured marketplace. |
| `switch_source` | Makes a plugin come from another marketplace: installs or enables it there, then disables the source active so far (it stays installed). |
| `reload` | Schedules `/reload-plugins` for the end of the turn, then sends Claude what is loaded now and its `resumePrompt`, so it carries on. `what: "skills"` schedules `/reload-skills` instead – it picks up skills added or changed on disk during the session – and `what: "both"` runs the two. |
| `note` | Reads or sets a marketplace's note. Claude sets one only when you ask; you get a toast. |
| `add_marketplace` | Adds a marketplace (`owner/repo` on GitHub, or an https URL) when you ask for it. One Claude added is **not approved** until you approve it, so nothing is installed from it before; you get a toast that says how. |

A short section in the system prompt explains them. Claude never removes a marketplace,
and never uninstalls: a switch disables the old source.

Changes run one at a time. While one runs – yours from the pane, or Claude's –
`update`, `install` and `switch_source` do not wait behind it but answer at once that
another change is running, and which step; `status` with `refresh: true` reads without
fetching and says so. Claude calls again when it is done.

## Hints, unasked

At the first prompt of a session and then at most every `hintIntervalMinutes` (60), the
plugin reads the local files (no network) and tells Claude what is pending – a block on
your prompt, or a single line on a tool result while it works:

- a newer version is installed than this session has loaded → reload when the turn can end
- a plugin is behind its marketplace → update
- an approved marketplace was not updated for more than `staleDays` (1) → refresh
- a marketplace **with a note** offers plugins that are not installed → the note decides
- another approved marketplace has a newer version of a plugin in use → switch

Nothing pending, no hint. The same finding is not repeated before the interval is over; a
change made elsewhere (another session updated a plugin) is noticed at your next prompt.

## Accounts and their libraries

Installed plugins belong to the machine, not to the account: switching to another account
(the account switcher, `/login`) leaves every installed plugin installed and enabled. What
does change is the **organization's library on claude.ai**: Claude Code keeps it per account
in `~/.claude/plugins/synced/<organization>_<account>/` and lists the active login's plugins
as `<name>@synced`.

- `status` and `/plugin-manager status` end with one line per library synced on this machine:
  the active login's and the other accounts' (as they were when last active here) – how many
  plugins, whether they are all installed here as well, which are only in the library, which
  are newer there than installed.
- The pane's list shows the same under **Accounts**.
- **After a switch** Claude is told at once – at the result of `mcp__account-switcher__switch`,
  or at the next prompt when the login changed elsewhere (the `/account` pane, another
  session, between sessions): what stays, what the new account's library brings, and what came
  only from the previous account's library and is missing now, with how to install it from a
  marketplace here (or which marketplace to add).

## Approving marketplaces

Every marketplace is approved unless the option `defaultBlocked` names it – by default
`claude-plugins-official, anthropics/*`, Anthropic's own. From a marketplace that is not
approved Claude does not install, update or switch: the tools refuse and say how you
approve it.

```
/plugin-manager allow claude-plugins-official
/plugin-manager block opensuperwhisper
```

Your own `/plugin-manager update <marketplace|plugin>` is never held back.

A marketplace Claude added itself (`add_marketplace`) starts out not approved, whatever
the default says, until you allow it. One you add (`/plugin-manager add <owner/repo>`, or the
field in the pane) follows the default. The option `modelAddsMarketplaces` turns adding off
for Claude.

## Notes

A note is your instruction for a marketplace; Claude reads it with every status and hint
and follows it (the plugin does not enforce it).

```
/plugin-manager note wemotion Keep every plugin from here installed and current: install what is missing, update, then reload.
/plugin-manager note wemotion            (shows it)
/plugin-manager note wemotion -          (removes it)
```

## /plugin-manager

Alone, it opens **the pane**. *The list* comes first: one row per marketplace with how many
of its plugins are installed, how many are behind, need a reload or are not installed, and
under it whether Claude may change plugins there, when it was last fetched and the start of
your note. A row is one button: click it, press its number, or move to it with Tab or the
arrows and press Enter. Below the list: **Fetch marketplaces** (`r`), **Update all** (`u`),
**Reload plugins** (`l`), **Reload skills** (`s`, runs `/reload-skills`) and a field to
**add a marketplace**.

*A marketplace's page* lists its plugins with their state (`✓` current, `↑` behind, `⟳`
installed but not loaded, `○` disabled, `+` not installed) and has the buttons **Model may
install and update from here: yes/no** (`m`), **Fetch and update its plugins** (`u`),
**Install the missing** (`i`) and the note as a field. Esc goes back to the list; on the
list it closes the pane. Where no surface draws a pane, `/plugin-manager` prints the status.

A **line at the top** of both pages says what is happening: while a change runs, the step
with a moving mark (`⠹ Updating ctm@wemotion (3/15) …`), and the same mark on the
marketplace's or plugin's row; afterwards how it ended (`✓ …`, or `✗ …` in red), until the
next change. The CLI tells no progress of its own, so the mark shows that something runs,
the count where the change knows it. A key pressed while a change runs waits behind it and
says so.

Mouse clicks reach the pane in a terminal only in fullscreen mode (`"tui": "fullscreen"` in
the settings); the keys work everywhere.

With a word: `status` (as text) · `refresh` · `update [all|<marketplace>|<plugin>[@<marketplace>]]` ·
`add <owner/repo|https-url>` · `allow|block <marketplace>` · `note <marketplace> [text|-]` ·
`pane <marketplace>` (opens its page) · `where` (what is read, and where).
In English or German (`language`, else Claude Code's language setting, else `LANG`).

## Options

`allowModelChanges` (true) · `defaultBlocked` · `staleDays` (1) · `hintIntervalMinutes`
(60, 0 = off) · `language` (auto) · `claudePath` (advanced).

## How it works

Reading – Claude Code's own files under `<config dir>/plugins`:
`known_marketplaces.json` (source, folder, `lastUpdated`), `installed_plugins.json`
(version, `gitCommitSha`, `installPath`, scope), each marketplace's
`.claude-plugin/marketplace.json` (per plugin: source, `sha`, `version`; for a plugin kept
inside the marketplace, its `plugin.json`), the `enabledPlugins` setting, and
`claude plugin list --json` for sources the files do not name (a plugin synced from
claude.ai that a local one shadows).

What this session has **loaded** is read from the engine's in-use markers,
`<cache>/<marketplace>/<plugin>/<version>/.in_use/<pid>`. Where none is found, what was
installed at the process's start or last `/reload-plugins` counts as loaded.

"Behind" means: the marketplace pins another commit than the one installed, or names a
higher version. Which of two commits is newer is only known where a version is: a
marketplace entry pinned to a commit of another repository names none, so the plugin
remembers which version each commit had when it was installed on this machine, and says
"another commit" where it does not know.

Changing – only these commands, by argument vector, never through a shell, names limited
to letters, digits and `. _ -`:

```
claude plugin marketplace update <marketplace>
claude plugin update|install|enable|disable <plugin>@<marketplace>
```

Approvals and notes are kept in the plugin's store, across sessions.

## Developing

```
claude plugin validate .
claude plugin test .
claude --plugin-dir .        # lays the types under .claude-plugin/types; then: tsc -p .
```

## Install

```
/plugin install plugin-manager --marketplace AlexCherrypi/plugin-manager
```
