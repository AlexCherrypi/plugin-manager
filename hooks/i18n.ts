// What the person reads, in English and German. English is the fallback for a language
// or a text not here. What the model reads (tool descriptions, its tool results, its
// briefing, the hints) stays English: it reads that most reliably. The overview and the
// results of an update are one text for both, so the model's copy is the English table.

export type Lang = 'en' | 'de'

const en = {
  // Spans
  min: (n: number) => `${n} min`,
  hmin: (h: number, m: number) => `${h} h ${m} min`,
  dh: (d: number, h: number) => `${d} d ${h} h`,

  // The overview
  header: (markets: number, plugins: number) => `Plugin manager – ${markets} marketplace${markets === 1 ? '' : 's'}, ${plugins} plugin${plugins === 1 ? '' : 's'} installed`,
  readLocal: 'Read from the local files; nothing was fetched.',
  refreshHint: '/plugin-manager refresh fetches the approved marketplaces first.',
  marketsTitle: 'Marketplaces',
  noMarkets: 'No marketplace is configured (claude plugin marketplace add <source>).',
  updatedAgo: (span: string) => `updated ${span} ago`,
  updatedUnknown: 'last update unknown',
  stale: (days: number) => `STALE (more than ${days} d)`,
  approved: 'approved',
  approvedByUser: 'approved (set with /plugin-manager allow)',
  notApproved: 'NOT approved',
  notApprovedByUser: 'NOT approved (set with /plugin-manager block)',
  notApprovedAdded: 'NOT approved yet – a model added it; /plugin-manager allow <name> approves it',
  badSource: (source: string) => `"${source}" is not a source this plugin accepts: owner/repo on GitHub, or an https URL.`,
  alreadyThere: (source: string, name: string) => `${source} is already configured as the marketplace ${name}.`,
  opAdded: (name: string, source: string, total: number) => `Marketplace ${name} added (${source}): it offers ${total} plugin${total === 1 ? '' : 's'}.`,
  opAddFailed: (source: string, why: string) => `Adding the marketplace ${source} failed – ${why}`,
  toastAddedByModel: (name: string, source: string) => `Plugin manager: the model added the marketplace ${name} (${source}). Not approved yet – /plugin-manager allow ${name} approves it.`,
  paneAwaiting: 'added by the model – waits for your approval',
  paneAdd: 'Add marketplace (owner/repo)',
  paneMore: (n: number) => `… and ${n} more not installed`,
  paneAddSubmit: 'Add',
  counts: (total: number, installed: number) => `${total} plugin${total === 1 ? '' : 's'}, ${installed} installed`,
  catalogUnreadable: 'catalog not readable',
  note: (byModel: boolean, text: string) => `Note (by ${byModel ? 'a model' : 'you'}): ${text}`,
  notInstalled: (list: string) => `Not installed: ${list}`,
  andMore: (n: number) => `… and ${n} more`,
  attentionTitle: (n: number) => `Needs attention (${n})`,
  allGood: 'Every installed plugin is on its marketplace\'s state and loaded.',
  rowReload: (id: string, loaded: string, installed: string) => `${id} – this session has ${loaded} loaded, ${installed} is installed`,
  rowNotLoaded: (id: string, installed: string) => `${id} – ${installed} is installed, but not loaded in this session`,
  rowBehind: (id: string, have: string, want: string) => `${id} – installed ${have}, the marketplace has ${want}`,
  rowGone: (id: string) => `${id} – no longer in its marketplace's catalog`,
  rowTwoActive: (name: string, list: string) => `${name} – enabled from several sources at once: ${list}`,
  dupTitle: (n: number) => `In several marketplaces (${n})`,
  dupActive: (name: string, where: string) => `${name} – active: ${where}`,
  dupNoneActive: (name: string, where: string) => `${name} – installed, not enabled: ${where}`,
  dupAlso: (market: string, what: string, relation: string) => `also in ${market}: ${what} – ${relation}`,
  relNewer: 'NEWER',
  relOlder: 'older',
  relSame: 'the same',
  relDifferent: 'another commit; whether newer or older is not known locally',
  relUnknown: 'version not known locally',
  dupInstalledOff: 'installed, disabled',
  dupNotApproved: 'marketplace not approved',
  versionUnknown: 'version unknown',
  currentTitle: (n: number) => `Up to date (${n})`,
  unknownTitle: (n: number) => `Not comparable locally (${n})`,
  disabledTitle: (n: number) => `Disabled (${n})`,
  otherTitle: 'Other sources (as `claude plugin list` names them)',
  doReload: '/reload-plugins',
  doUpdate: (id: string) => `/plugin-manager update ${id}`,

  // What an update, install or switch did
  opRefreshed: (market: string) => `${market}: marketplace fetched`,
  opRefreshFailed: (market: string, why: string) => `${market}: marketplace NOT fetched – ${why}`,
  opSkippedBlocked: (what: string, market: string) => `${what}: skipped – ${market} is not approved`,
  opCurrent: (id: string, version: string) => `${id}: already current (${version})`,
  opUpdated: (id: string, from: string, to: string) => `${id}: ${from} → ${to}`,
  opUnchanged: (id: string, version: string, said: string) => `${id}: unchanged (${version})${said ? ` – claude said: ${said}` : ''}`,
  opFailed: (id: string, why: string) => `${id}: FAILED – ${why}`,
  opNothing: 'Nothing to update.',
  opNotLoaded: (list: string) => `Installed, not loaded in this session yet: ${list}.`,
  opReloadUser: '/reload-plugins loads them.',

  // /plugin-manager
  usage:
    'Usage: /plugin-manager [status] – marketplaces and plugins, what is behind, what is loaded\n' +
    '· refresh – fetch the approved marketplaces, then the same\n' +
    '· update [all|<marketplace>|<plugin>[@<marketplace>]] – update plugins (all = those from approved marketplaces)\n' +
    '· allow <marketplace> · block <marketplace> – whether the model may install, update and switch from it\n' +
    '· note <marketplace> [text] – your instructions for it, which the model follows (no text shows the note, - removes it)\n' +
    '· add <owner/repo|https-url> – add a marketplace\n' +
    '· restart [prompt] – restart this session onto the installed Claude Code (runs claude update first); with a prompt, the model carries on with it\n' +
    '· where – what the plugin reads, and where',
  nameMarket: (known: string | null) => `Name the marketplace${known ? ` (known: ${known})` : ' – none is configured'}.`,
  noMarket: (name: string, known: string | null) => `No marketplace "${name}"${known ? ` (known: ${known})` : ' – none is configured'}.`,
  noPlugin: (name: string) => `No installed plugin or marketplace "${name}".`,
  badName: (name: string) => `"${name}" is not a name this plugin accepts (letters, digits, . _ - only).`,
  nowAllowed: (name: string) => `The model may now install, update and switch plugins from ${name}.`,
  nowBlocked: (name: string) => `The model may no longer install, update or switch plugins from ${name}. You still can: /plugin-manager update ${name}.`,
  noteSet: (name: string, text: string) => `Note on ${name}: ${text}`,
  noteRemoved: (name: string) => `Note on ${name} removed.`,
  noteNone: (name: string) => `${name} has no note. /plugin-manager note ${name} <text> sets one.`,
  paneTitle: 'Plugins and marketplaces',
  paneOpened: 'Plugin manager opened: pick a marketplace to see its plugins and change its settings. /plugin-manager status prints the same as text.',
  paneHelp: 'Click a marketplace or press its number to see its plugins and change its settings. Esc closes.',
  paneHelpTouch: 'Tap a marketplace to see its plugins and change its settings.',
  paneHelpMarket: 'Click or press the letter · Tab to the note field, Enter saves it · Esc: back to the list',
  paneHelpMarketTouch: 'The note is set with /plugin-manager note <marketplace> <text>.',
  paneBack: 'All marketplaces',
  paneCounts: (installed: number, total: number) => `${installed}/${total} installed`,
  paneBehind: (n: number) => `${n} behind`,
  paneReloadN: (n: number) => `${n} need a reload`,
  paneMissingN: (n: number) => `${n} missing`,
  paneAllowed: 'the model may change plugins here',
  paneBlocked: 'not approved for the model',
  paneStale: 'stale',
  paneDisabled: 'disabled',
  paneReloadDue: 'installed, not loaded yet – reload',
  paneGone: 'no longer in the marketplace',
  paneNotInstalled: 'not installed',
  paneNoPlugins: 'This marketplace offers no plugins (or its catalog cannot be read).',
  paneMay: (allowed: boolean) => `Model may install and update from here: ${allowed ? 'yes' : 'no'}`,
  paneUpdateMarket: 'Fetch and update its plugins',
  paneInstallMissing: (n: number) => `Install the ${n} missing`,
  paneNote: 'Note',
  paneSaveNote: 'Save note',
  paneFetch: 'Fetch marketplaces',
  paneUpdateAll: 'Update all',
  paneReload: 'Reload plugins',
  paneReloadSkills: 'Reload skills',
  paneReloadBusy: 'Plugin manager: Claude is working – reload when the turn has ended (or let Claude do it).',
  paneWorking: 'Plugin manager: working …',
  paneIdle: 'Nothing is running.',
  paneLibTitle: 'Accounts – their organization\'s library on claude.ai',
  libTitle: 'Accounts and their organization\'s library on claude.ai (installed plugins belong to this machine, not to the account)',
  libActive: 'active login',
  libOther: 'other account',
  libUnknownAccount: (org: string, repo: string | null) => `account of organization ${org}${repo ? ` (library from ${repo})` : ''}`,
  libSynced: (ago: string) => `synced ${ago} ago`,
  libNone: 'no plugins in its library',
  libCount: (n: number) => `${n} plugin${n === 1 ? '' : 's'}`,
  libAllHere: 'all installed here as well',
  libOnlyThere: (list: string) => `only in the library: ${list}`,
  libNewer: (list: string) => `newer in the library than installed: ${list}`,
  actChecking: 'Checking what is installed',
  actWaiting: 'Waiting for the change that runs',
  actFetching: (market: string) => `Fetching the marketplace ${market}`,
  actAdding: (source: string) => `Adding the marketplace ${source}`,
  actUpdating: (id: string) => `Updating ${id}`,
  actInstalling: (id: string) => `Installing ${id}`,
  actEnabling: (id: string) => `Enabling ${id}`,
  actDisabling: (id: string) => `Disabling ${id}`,
  paneDone: 'Plugin manager: done',
  paneInstalled: (list: string) => `Installed: ${list}`,
  failed: (why: string) => `Plugin manager: that did not work – ${why}`,

  // /plugin-manager where
  whereConfig: (dir: string | null) => `Claude Code's plugin folder: ${dir ?? 'not found (no HOME)'}`,
  whereFiles: (known: boolean, installed: boolean) =>
    `known_marketplaces.json: ${known ? 'read' : 'NOT readable'} · installed_plugins.json: ${installed ? 'read' : 'NOT readable'}`,
  whereExe: (exe: string) => `Changes run through: ${exe} plugin …`,
  wherePid: (pid: string | null) => `This session's process: ${pid ?? 'unknown'}`,
  whereLoaded: (how: 'markers' | 'snapshot' | 'unknown'): string =>
    how === 'markers'
      ? 'Loaded versions: read from the engine\'s in-use markers in the plugin cache.'
      : how === 'snapshot'
        ? 'Loaded versions: no in-use marker of this session found; taken from what was installed when the plugins were last loaded.'
        : 'Loaded versions: unknown in this session.',
  whereHints: (minutes: number, days: number) =>
    minutes > 0 ? `Hints to the model: at most every ${minutes} min · a marketplace is stale after ${days} d` : 'Hints to the model: off',
  whereModel: (may: boolean) => `The model may update, install and switch on its own: ${may ? 'yes, in approved marketplaces' : 'no (option allowModelChanges)'}`,

  // Toasts
  toastNoteByModel: (name: string, note: string | null) =>
    note ? `Plugin manager: the model set the note on ${name}: ${note}` : `Plugin manager: the model removed the note on ${name}`,
  toastInstalled: (id: string) => `Plugin manager: the model installed ${id}`,
  toastUpdated: (list: string) => `Plugin manager: the model updated ${list}`,
  toastSwitched: (name: string, market: string) => `Plugin manager: the model switched ${name} to ${market}`,
  toastReloadDropped: 'Plugin manager: scheduled reload dropped (turn interrupted)',
  toastReloadFailed: (why: string) => `Plugin manager: plugin reload failed – ${why}`,
  toastSkillsFailed: (why: string) => `Plugin manager: skill reload failed – ${why}`,

  // Claude Code itself
  actEngineUpdate: 'Running claude update',
  engineUnknown: (running: string | null, installed: string | null) => `Claude Code: this session runs ${running ?? '?'}; installed: ${installed ?? 'not readable (no claude on the PATH?)'}.`,
  engineCurrent: (v: string) => `Claude Code: ${v}, as installed.`,
  enginePending: (running: string, installed: string) => `Claude Code: this session runs ${running}, installed is ${installed} – /plugin-manager restart restarts it onto that.`,
  restartScheduled: (from: string | null, to: string | null, afterTurn: boolean) =>
    `This session restarts onto Claude Code ${to ?? '?'} (it runs ${from ?? '?'}) ${afterTurn ? 'once the running turn has ended' : 'in a moment'}. What runs inside this process ends with it.`,
  restartCannot: (why: string, session: string) => `This session cannot restart itself${why ? `: ${why}` : ''}. End it and start it again with: claude --resume ${session}`,
  restartTakeover: 'No tmux pane hosts this session, so it carries on as a background session: this terminal returns to the shell, and a line there names the command that opens it again (claude attach <id>).',
  ttyRestarted: (to: string | null, _session: string, _log: string) => `[plugin-manager] This session was restarted${to ? ` onto Claude Code ${to}` : ''} and carries on in the background. Open it here again with: claude attach %s`,
  ttyRestartedUnnamed: (to: string | null, _session: string, _log: string) => `[plugin-manager] This session was restarted${to ? ` onto Claude Code ${to}` : ''} and carries on in the background. claude agents lists it, claude attach <id> opens it here again.`,
  ttyRestartFailed: (_to: string | null, session: string, log: string) => `[plugin-manager] The restart did not work (details: ${log}). Continue the session with: claude --resume ${session}`,
  toastRestartScheduled: (from: string | null, to: string | null) => `Plugin manager: the model restarts this session at the end of its turn (Claude Code ${from ?? '?'} → ${to ?? '?'})`,
  toastRestartDropped: 'Plugin manager: scheduled restart dropped (turn interrupted)',
  toastRestarted: (from: string | null, to: string | null) => `Plugin manager: session restarted (Claude Code ${from ?? '?'} → ${to ?? '?'})`,
  toastRestartFailed: (why: string) => `Plugin manager: the restart did not happen – ${why}`,
}

type Messages = typeof en

const de: Partial<Messages> = {
  min: n => `${n} Min.`,
  hmin: (h, m) => `${h} Std. ${m} Min.`,
  dh: (d, h) => `${d} T. ${h} Std.`,

  header: (markets, plugins) => `Plugin-Manager – ${markets} Marketplace${markets === 1 ? '' : 's'}, ${plugins} Plugin${plugins === 1 ? '' : 's'} installiert`,
  readLocal: 'Aus den lokalen Dateien gelesen; es wurde nichts abgerufen.',
  refreshHint: '/plugin-manager refresh ruft vorher die freigegebenen Marketplaces ab.',
  marketsTitle: 'Marketplaces',
  noMarkets: 'Kein Marketplace eingerichtet (claude plugin marketplace add <Quelle>).',
  updatedAgo: span => `vor ${span} aktualisiert`,
  updatedUnknown: 'letzte Aktualisierung unbekannt',
  stale: days => `VERALTET (älter als ${days} T.)`,
  approved: 'freigegeben',
  approvedByUser: 'freigegeben (mit /plugin-manager allow gesetzt)',
  notApproved: 'NICHT freigegeben',
  notApprovedByUser: 'NICHT freigegeben (mit /plugin-manager block gesetzt)',
  notApprovedAdded: 'noch NICHT freigegeben – ein Modell hat ihn hinzugefügt; /plugin-manager allow <Name> gibt ihn frei',
  badSource: source => `„${source}“ ist keine Quelle, die dieses Plugin annimmt: owner/repo auf GitHub oder eine https-Adresse.`,
  alreadyThere: (source, name) => `${source} ist schon als Marketplace ${name} eingerichtet.`,
  opAdded: (name, source, total) => `Marketplace ${name} hinzugefügt (${source}): Er bietet ${total} Plugin${total === 1 ? '' : 's'} an.`,
  opAddFailed: (source, why) => `Hinzufügen des Marketplace ${source} fehlgeschlagen – ${why}`,
  toastAddedByModel: (name, source) => `Plugin-Manager: Das Modell hat den Marketplace ${name} hinzugefügt (${source}). Noch nicht freigegeben – /plugin-manager allow ${name} gibt ihn frei.`,
  paneAwaiting: 'von der KI hinzugefügt – wartet auf deine Freigabe',
  paneAdd: 'Marketplace hinzufügen (owner/repo)',
  paneMore: n => `… und ${n} weitere nicht installiert`,
  paneAddSubmit: 'Hinzufügen',
  counts: (total, installed) => `${total} Plugin${total === 1 ? '' : 's'}, ${installed} installiert`,
  catalogUnreadable: 'Katalog nicht lesbar',
  note: (byModel, text) => `Notiz (von ${byModel ? 'einem Modell' : 'dir'}): ${text}`,
  notInstalled: list => `Nicht installiert: ${list}`,
  andMore: n => `… und ${n} weitere`,
  attentionTitle: n => `Zu tun (${n})`,
  allGood: 'Jedes installierte Plugin ist auf dem Stand seines Marketplace und geladen.',
  rowReload: (id, loaded, installed) => `${id} – diese Sitzung hat ${loaded} geladen, installiert ist ${installed}`,
  rowNotLoaded: (id, installed) => `${id} – ${installed} ist installiert, in dieser Sitzung aber nicht geladen`,
  rowBehind: (id, have, want) => `${id} – installiert ${have}, der Marketplace hat ${want}`,
  rowGone: id => `${id} – steht nicht mehr im Katalog seines Marketplace`,
  rowTwoActive: (name, list) => `${name} – aus mehreren Quellen zugleich aktiviert: ${list}`,
  dupTitle: n => `In mehreren Marketplaces (${n})`,
  dupActive: (name, where) => `${name} – aktiv: ${where}`,
  dupNoneActive: (name, where) => `${name} – installiert, nicht aktiviert: ${where}`,
  dupAlso: (market, what, relation) => `auch in ${market}: ${what} – ${relation}`,
  relNewer: 'NEUER',
  relOlder: 'älter',
  relSame: 'derselbe Stand',
  relDifferent: 'anderer Commit; ob neuer oder älter, ist lokal nicht bekannt',
  relUnknown: 'Version lokal nicht bekannt',
  dupInstalledOff: 'installiert, deaktiviert',
  dupNotApproved: 'Marketplace nicht freigegeben',
  versionUnknown: 'Version unbekannt',
  currentTitle: n => `Aktuell (${n})`,
  unknownTitle: n => `Lokal nicht vergleichbar (${n})`,
  disabledTitle: n => `Deaktiviert (${n})`,
  otherTitle: 'Weitere Quellen (wie `claude plugin list` sie nennt)',

  opRefreshed: market => `${market}: Marketplace abgerufen`,
  opRefreshFailed: (market, why) => `${market}: Marketplace NICHT abgerufen – ${why}`,
  opSkippedBlocked: (what, market) => `${what}: übersprungen – ${market} ist nicht freigegeben`,
  opCurrent: (id, version) => `${id}: schon aktuell (${version})`,
  opUnchanged: (id, version, said) => `${id}: unverändert (${version})${said ? ` – claude meldet: ${said}` : ''}`,
  opFailed: (id, why) => `${id}: FEHLGESCHLAGEN – ${why}`,
  opNothing: 'Nichts zu aktualisieren.',
  opNotLoaded: list => `Installiert, in dieser Sitzung noch nicht geladen: ${list}.`,
  opReloadUser: '/reload-plugins lädt sie.',

  usage:
    'Aufruf: /plugin-manager [status] – Marketplaces und Plugins, was zurückliegt, was geladen ist\n' +
    '· refresh – die freigegebenen Marketplaces abrufen, dann dasselbe\n' +
    '· update [all|<Marketplace>|<Plugin>[@<Marketplace>]] – Plugins aktualisieren (all = die aus freigegebenen Marketplaces)\n' +
    '· allow <Marketplace> · block <Marketplace> – ob das Modell daraus installieren, aktualisieren und wechseln darf\n' +
    '· note <Marketplace> [Text] – deine Anweisungen dazu, die das Modell befolgt (ohne Text: Notiz zeigen, - entfernt sie)\n' +
    '· add <owner/repo|https-Adresse> – einen Marketplace hinzufügen\n' +
    '· restart [Prompt] – diese Sitzung auf dem installierten Claude Code neu starten (vorher claude update); mit Prompt macht das Modell damit weiter\n' +
    '· where – was das Plugin liest und wo',
  nameMarket: known => `Nenne den Marketplace${known ? ` (bekannt: ${known})` : ' – es ist keiner eingerichtet'}.`,
  noMarket: (name, known) => `Kein Marketplace „${name}“${known ? ` (bekannt: ${known})` : ' – es ist keiner eingerichtet'}.`,
  noPlugin: name => `Kein installiertes Plugin und kein Marketplace „${name}“.`,
  badName: name => `„${name}“ ist kein Name, den dieses Plugin annimmt (nur Buchstaben, Ziffern, . _ -).`,
  nowAllowed: name => `Das Modell darf jetzt Plugins aus ${name} installieren, aktualisieren und dorthin wechseln.`,
  nowBlocked: name => `Das Modell darf aus ${name} nichts mehr installieren, aktualisieren oder dorthin wechseln. Du schon: /plugin-manager update ${name}.`,
  noteSet: (name, text) => `Notiz zu ${name}: ${text}`,
  noteRemoved: name => `Notiz zu ${name} entfernt.`,
  noteNone: name => `${name} hat keine Notiz. /plugin-manager note ${name} <Text> setzt eine.`,
  paneTitle: 'Plugins und Marketplaces',
  paneOpened: 'Plugin-Manager geöffnet: Wähle einen Marketplace, um seine Plugins zu sehen und seine Einstellungen zu ändern. /plugin-manager status gibt dasselbe als Text aus.',
  paneHelp: 'Klick auf einen Marketplace oder seine Nummer zeigt seine Plugins und Einstellungen. Esc schließt.',
  paneHelpTouch: 'Tippe auf einen Marketplace, um seine Plugins und Einstellungen zu sehen.',
  paneHelpMarket: 'Klick oder Buchstabe · Tab zum Notizfeld, Enter speichert · Esc: zurück zur Liste',
  paneHelpMarketTouch: 'Die Notiz setzt du mit /plugin-manager note <Marketplace> <Text>.',
  paneBack: 'Alle Marketplaces',
  paneCounts: (installed, total) => `${installed}/${total} installiert`,
  paneBehind: n => `${n} veraltet`,
  paneReloadN: n => `${n} brauchen einen Reload`,
  paneMissingN: n => `${n} fehlen`,
  paneAllowed: 'die KI darf hier Plugins ändern',
  paneBlocked: 'für die KI nicht freigegeben',
  paneStale: 'veraltet',
  paneDisabled: 'deaktiviert',
  paneReloadDue: 'installiert, noch nicht geladen – Reload',
  paneGone: 'nicht mehr im Marketplace',
  paneNotInstalled: 'nicht installiert',
  paneNoPlugins: 'Dieser Marketplace bietet keine Plugins an (oder sein Katalog ist nicht lesbar).',
  paneMay: allowed => `KI darf von hier installieren und aktualisieren: ${allowed ? 'ja' : 'nein'}`,
  paneUpdateMarket: 'Abrufen und Plugins aktualisieren',
  paneInstallMissing: n => `Die ${n} fehlenden installieren`,
  paneNote: 'Notiz',
  paneSaveNote: 'Notiz speichern',
  paneFetch: 'Marketplaces abrufen',
  paneUpdateAll: 'Alle aktualisieren',
  paneReload: 'Plugins neu laden',
  paneReloadSkills: 'Skills neu laden',
  paneReloadBusy: 'Plugin-Manager: Claude arbeitet gerade – Reload, wenn der Turn zu Ende ist (oder Claude macht es).',
  paneWorking: 'Plugin-Manager: arbeitet …',
  paneIdle: 'Gerade läuft nichts.',
  paneLibTitle: 'Konten – die Bibliothek ihrer Organisation auf claude.ai',
  libTitle: 'Konten und die Bibliothek ihrer Organisation auf claude.ai (installierte Plugins gehören dem Rechner, nicht dem Konto)',
  libActive: 'aktiver Login',
  libOther: 'anderes Konto',
  libUnknownAccount: (org, repo) => `Konto der Organisation ${org}${repo ? ` (Bibliothek aus ${repo})` : ''}`,
  libSynced: ago => `synchronisiert vor ${ago}`,
  libNone: 'keine Plugins in seiner Bibliothek',
  libCount: n => `${n} Plugin${n === 1 ? '' : 's'}`,
  libAllHere: 'alle auch hier installiert',
  libOnlyThere: list => `nur in der Bibliothek: ${list}`,
  libNewer: list => `in der Bibliothek neuer als installiert: ${list}`,
  actChecking: 'Prüfe, was installiert ist',
  actWaiting: 'Warte auf die laufende Änderung',
  actFetching: market => `Rufe den Marketplace ${market} ab`,
  actAdding: source => `Füge den Marketplace ${source} hinzu`,
  actUpdating: id => `Aktualisiere ${id}`,
  actInstalling: id => `Installiere ${id}`,
  actEnabling: id => `Aktiviere ${id}`,
  actDisabling: id => `Deaktiviere ${id}`,
  paneDone: 'Plugin-Manager: fertig',
  paneInstalled: list => `Installiert: ${list}`,
  failed: why => `Plugin-Manager: Das hat nicht geklappt – ${why}`,

  whereConfig: dir => `Plugin-Ordner von Claude Code: ${dir ?? 'nicht gefunden (kein HOME)'}`,
  whereFiles: (known, installed) =>
    `known_marketplaces.json: ${known ? 'gelesen' : 'NICHT lesbar'} · installed_plugins.json: ${installed ? 'gelesen' : 'NICHT lesbar'}`,
  whereExe: exe => `Änderungen laufen über: ${exe} plugin …`,
  wherePid: pid => `Prozess dieser Sitzung: ${pid ?? 'unbekannt'}`,
  whereLoaded: how =>
    how === 'markers'
      ? 'Geladene Versionen: aus den In-use-Markern der Engine im Plugin-Cache gelesen.'
      : how === 'snapshot'
        ? 'Geladene Versionen: kein In-use-Marker dieser Sitzung gefunden; genommen wird, was beim letzten Laden der Plugins installiert war.'
        : 'Geladene Versionen: in dieser Sitzung unbekannt.',
  whereHints: (minutes, days) =>
    minutes > 0 ? `Hinweise ans Modell: höchstens alle ${minutes} Min. · ein Marketplace gilt nach ${days} T. als veraltet` : 'Hinweise ans Modell: aus',
  whereModel: may => `Das Modell darf selbst aktualisieren, installieren und wechseln: ${may ? 'ja, in freigegebenen Marketplaces' : 'nein (Option allowModelChanges)'}`,

  toastNoteByModel: (name, note) =>
    note ? `Plugin-Manager: Das Modell hat die Notiz zu ${name} gesetzt: ${note}` : `Plugin-Manager: Das Modell hat die Notiz zu ${name} entfernt`,
  toastInstalled: id => `Plugin-Manager: Das Modell hat ${id} installiert`,
  toastUpdated: list => `Plugin-Manager: Das Modell hat ${list} aktualisiert`,
  toastSwitched: (name, market) => `Plugin-Manager: Das Modell hat ${name} auf ${market} umgestellt`,
  toastReloadDropped: 'Plugin-Manager: geplanter Reload verworfen (Turn unterbrochen)',
  toastReloadFailed: why => `Plugin-Manager: Plugin-Reload fehlgeschlagen – ${why}`,
  toastSkillsFailed: why => `Plugin-Manager: Skill-Reload fehlgeschlagen – ${why}`,

  actEngineUpdate: 'claude update läuft',
  engineUnknown: (running, installed) => `Claude Code: Diese Sitzung läuft auf ${running ?? '?'}; installiert: ${installed ?? 'nicht lesbar (kein claude im PATH?)'}.`,
  engineCurrent: v => `Claude Code: ${v}, wie installiert.`,
  enginePending: (running, installed) => `Claude Code: Diese Sitzung läuft auf ${running}, installiert ist ${installed} – /plugin-manager restart startet sie darauf neu.`,
  restartScheduled: (from, to, afterTurn) =>
    `Diese Sitzung startet auf Claude Code ${to ?? '?'} neu (sie läuft auf ${from ?? '?'}), ${afterTurn ? 'sobald der laufende Turn zu Ende ist' : 'gleich'}. Was in diesem Prozess läuft, endet mit ihm.`,
  restartCannot: (why, session) => `Diese Sitzung kann sich nicht selbst neu starten${why ? `: ${why}` : ''}. Beende sie und starte sie neu mit: claude --resume ${session}`,
  restartTakeover: 'Kein tmux-Pane hostet diese Sitzung, deshalb läuft sie als Hintergrund-Sitzung weiter: Dieses Terminal fällt in die Shell zurück, und eine Zeile dort nennt den Befehl, der sie wieder öffnet (claude attach <id>).',
  ttyRestarted: (to, _session, _log) => `[plugin-manager] Diese Sitzung wurde neu gestartet${to ? ` (Claude Code ${to})` : ''} und läuft im Hintergrund weiter. Hier wieder öffnen mit: claude attach %s`,
  ttyRestartedUnnamed: (to, _session, _log) => `[plugin-manager] Diese Sitzung wurde neu gestartet${to ? ` (Claude Code ${to})` : ''} und läuft im Hintergrund weiter. claude agents listet sie, claude attach <id> öffnet sie hier wieder.`,
  ttyRestartFailed: (_to, session, log) => `[plugin-manager] Der Neustart hat nicht geklappt (Näheres: ${log}). Sitzung fortsetzen mit: claude --resume ${session}`,
  toastRestartScheduled: (from, to) => `Plugin-Manager: Das Modell startet diese Sitzung am Ende seines Turns neu (Claude Code ${from ?? '?'} → ${to ?? '?'})`,
  toastRestartDropped: 'Plugin-Manager: geplanter Neustart verworfen (Turn unterbrochen)',
  toastRestarted: (from, to) => `Plugin-Manager: Sitzung neu gestartet (Claude Code ${from ?? '?'} → ${to ?? '?'})`,
  toastRestartFailed: why => `Plugin-Manager: Der Neustart fand nicht statt – ${why}`,
}

const TABLES: Record<Lang, Partial<Messages>> = { en, de }

// The text for `lang`, else the English one.
export function msg<K extends keyof Messages>(lang: Lang, key: K): Messages[K] {
  return (TABLES[lang][key] ?? en[key]) as Messages[K]
}

// "de_DE.UTF-8", "german", "Deutsch", "en" … → a language here, else null.
export function langOf(value: string | undefined | null): Lang | null {
  const v = (value ?? '').trim().toLowerCase()
  if (!v) return null
  if (/^(de|ger|deu|deutsch)/.test(v)) return 'de'
  if (/^(en|eng)/.test(v)) return 'en'
  return null
}
