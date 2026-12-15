import { describe, expect, mock, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import type { EngineInterface, On } from 'claude-code'

const NOW = Date.parse('2026-11-28T09:00:00.000Z')
const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR
const PLUGINS = '/home/u/.claude/plugins'
const KNOWN = `${PLUGINS}/known_marketplaces.json`
const INSTALLED = `${PLUGINS}/installed_plugins.json`
const PID = '4242'

const SHA = {
  ctm16: '968aeeed17cb54d08a04b14068effd50f276b272',
  ctm14: '24eab3867c0fd1a15c84f4bb8965e4484ce13ef1',
  barsOld: 'bb301876b1d537ac69bd9a2c6e59a10cee4b7491',
  barsNew: '17ddf11e1ca842f61d0bd8460a3c232d419ac832',
  market: '1d7b817548ec6538f76761e6eb67f220581ad27d',
}

type WorldOpts = {
  // The session's id; restarts need one shaped like a real id.
  session?: string
  env?: Record<string, string>
  store?: Record<string, unknown>
  // No in-use markers in the cache (another build, another system).
  noMarkers?: boolean
  // Every plugin is installed as its marketplace has it, and loaded so.
  allCurrent?: boolean
  // A surface draws the pane.
  pane?: boolean
}

// The machine beneath the plugin: Claude Code's plugin files, its settings, the `claude
// plugin` CLI (which changes those files as the real one does) and /reload-plugins.
function world(on: On, opts: WorldOpts = {}) {
  const files = new Map<string, string>()
  const mtimes = new Map<string, number>()
  let tick = 1
  const put = (path: string, value: unknown) => {
    files.set(path, typeof value === 'string' ? value : JSON.stringify(value))
    mtimes.set(path, tick++)
  }
  const get = (path: string) => JSON.parse(files.get(path) as string)
  const loc = (market: string) => `${PLUGINS}/marketplaces/${market}`
  const cache = (market: string, plugin: string, version: string) => `${PLUGINS}/cache/${market}/${plugin}/${version}`
  const iso = (ms: number) => new Date(ms).toISOString()

  put(KNOWN, {
    wemotion: { source: { source: 'github', repo: 'wemotion-gmbh/claude-plugins' }, installLocation: loc('wemotion'), lastUpdated: iso(NOW - HOUR), autoUpdate: true },
    alexcherrypi: { source: { source: 'github', repo: 'AlexCherrypi/alexcherrypi-plugins' }, installLocation: loc('alexcherrypi'), lastUpdated: iso(NOW - 2 * HOUR) },
    'claude-plugins-official': {
      source: { source: 'github', repo: 'anthropics/claude-plugins-official' },
      installLocation: loc('claude-plugins-official'),
      lastUpdated: iso(NOW - 3 * DAY),
    },
  })
  put(`${loc('wemotion')}/.claude-plugin/marketplace.json`, {
    name: 'wemotion',
    plugins: [
      { name: 'ctm', source: { source: 'github', repo: 'AlexCherrypi/ctm', sha: SHA.ctm16 } },
      { name: 'limit-bars', source: { source: 'github', repo: 'AlexCherrypi/limit-bars', sha: opts.allCurrent ? SHA.barsOld : SHA.barsNew } },
      { name: 'team-cockpit', source: './plugins/team-cockpit' },
      { name: 'new-tool', source: './plugins/new-tool' },
    ],
  })
  put(`${loc('wemotion')}/plugins/team-cockpit/.claude-plugin/plugin.json`, { name: 'team-cockpit', version: '1.13.0' })
  put(`${loc('wemotion')}/plugins/new-tool/.claude-plugin/plugin.json`, { name: 'new-tool', version: '0.1.0' })
  put(`${loc('alexcherrypi')}/.claude-plugin/marketplace.json`, {
    name: 'alexcherrypi',
    plugins: [{ name: 'ctm', source: { source: 'github', repo: 'AlexCherrypi/ctm', sha: SHA.ctm14 } }],
  })
  put(`${loc('claude-plugins-official')}/.claude-plugin/marketplace.json`, {
    name: 'claude-plugins-official',
    plugins: [
      { name: 'frontend-design', source: './plugins/frontend-design', version: opts.allCurrent ? '1.1.1' : '1.2.0' },
      { name: 'swift-lsp', source: './plugins/swift-lsp', version: '1.0.0' },
    ],
  })
  const entry = (market: string, plugin: string, version: string, gitCommitSha: string) => ({
    scope: 'user',
    installPath: cache(market, plugin, version),
    version,
    installedAt: iso(NOW - 30 * DAY),
    lastUpdated: iso(NOW - HOUR),
    gitCommitSha,
  })
  put(INSTALLED, {
    version: 2,
    plugins: {
      'ctm@wemotion': [entry('wemotion', 'ctm', '0.16.0', SHA.ctm16)],
      'limit-bars@wemotion': [entry('wemotion', 'limit-bars', '0.5.0', SHA.barsOld)],
      'team-cockpit@wemotion': [entry('wemotion', 'team-cockpit', '1.13.0', SHA.market)],
      'frontend-design@claude-plugins-official': [entry('claude-plugins-official', 'frontend-design', '1.1.1', 'f8c5e7a1dcb71b10cb74586224b5401f3de5db28')],
    },
  })
  const seen = {
    files,
    put,
    get,
    cache,
    loc,
    enabled: {
      'ctm@wemotion': true,
      'limit-bars@wemotion': true,
      'team-cockpit@wemotion': true,
      'frontend-design@claude-plugins-official': true,
    } as Record<string, boolean>,
    // commit -> the version that commit's plugin.json names
    versions: { [SHA.barsNew]: '0.6.0', [SHA.ctm14]: '0.14.0', [SHA.ctm16]: '0.16.0' } as Record<string, string>,
    stored: { ...opts.store } as Record<string, unknown>,
    // Claude Code itself: what this session runs, what `claude --version` names, what
    // `claude update` installs, how the session is hosted, and the helper a restart started.
    engine: {
      running: '2.1.346',
      installed: '2.1.346',
      afterUpdate: null as string | null,
      tty: '??', // what `ps -o tty=` prints for the session's process: ?? = no terminal
      launch: '', // the command that starts the helper
      agents: [] as unknown[],
      panePid: '',
      ppid: '',
      runs: [] as string[],
      script: '',
    },
    // What `claude plugin list --json` answers.
    list: [] as unknown[],
    // verb -> what the CLI says as it fails
    fail: new Map<string, string>(),
    commands: [] as string[][],
    slash: [] as string[],
    prompts: [] as string[],
    toasts: [] as string[],
    reloadSays: 'Reloaded: 4 plugins · 0 errors',
    // The engine does not reload: it says this instead, or ('reject') refuses the command.
    reloadFails: null as string | null,
    // The engine refuses /reload-skills.
    skillsFail: false,
    // Called while a CLI run is under way, with the engine as the plugin's hooks see it.
    onRun: null as ((inner: EngineInterface, argv: readonly string[]) => Promise<void>) | null,
  }
  // The engine's markers: this process loaded these version folders. ctm was updated by
  // another session since: 0.14.0 is loaded, 0.16.0 installed.
  const mark = (market: string, plugin: string, version: string) => put(`${cache(market, plugin, version)}/.in_use/${PID}`, { pid: Number(PID), procStart: 'x' })
  if (!opts.noMarkers) {
    mark('wemotion', 'ctm', opts.allCurrent ? '0.16.0' : '0.14.0')
    mark('wemotion', 'limit-bars', '0.5.0')
    mark('wemotion', 'team-cockpit', '1.13.0')
    mark('claude-plugins-official', 'frontend-design', '1.1.1')
  }

  mock.env(on, { HOME: '/home/u', CLAUDE_PID: PID, LANG: 'en_US.UTF-8', ...opts.env })
  // The store, held here so the tests can read what the plugin kept.
  on('store.get', (_$, e) => ({ value: seen.stored[(e as unknown as { key: string }).key] }) as never)
  on('store.set', (_$, e) => {
    const s = e as unknown as { key: string; value: unknown }
    seen.stored[s.key] = s.value
    return { value: undefined } as never
  })
  on('store.delete', (_$, e) => {
    delete seen.stored[(e as unknown as { key: string }).key]
    return { value: undefined } as never
  })
  const clock = mock.clock(on, { now: NOW })
  const missing = (path: string) => Object.assign(new Error(`ENOENT: ${path}`), { code: 'ENOENT' })
  const isDir = (path: string) => [...files.keys()].some(k => k.startsWith(`${path}/`))
  on('fs.read', (_$, e) => {
    const text = files.get(e.path)
    if (text === undefined) throw missing(e.path)
    return { value: text } as never
  })
  on('fs.stat', (_$, e) => {
    if (files.has(e.path)) return { value: { kind: 'file', size: 1, mtimeMs: mtimes.get(e.path) ?? 0, isLink: false } } as never
    if (isDir(e.path)) return { value: { kind: 'dir', size: 0, mtimeMs: 0, isLink: false } } as never
    throw missing(e.path)
  })
  on('fs.list', (_$, e) => {
    const names = new Set([...files.keys()].filter(k => k.startsWith(`${e.path}/`)).map(k => k.slice(String(e.path).length + 1).split('/')[0]!))
    return { value: [...names].map(name => ({ name, kind: isDir(`${e.path}/${name}`) ? 'dir' : 'file', size: 1, mtimeMs: 1, isLink: false })) } as never
  })
  on('settings.read', () => ({ value: { enabledPlugins: { ...seen.enabled } } }) as never)
  on('session.id', () => ({ value: opts.session ?? 'sess-1' }) as never)
  on('session.version', () => ({ value: { version: seen.engine.running } }) as never)
  on('session.cwd', () => ({ value: '/work' }) as never)

  // `claude plugin …`, changing the files as the real CLI does.
  on('process.run', async (_$, e) => {
    const done = (exitCode: number, stdout = '', stderr = '') => ({ value: { exitCode, stdout, stderr, isStdoutTruncated: false, isStderrTruncated: false } }) as never
    // Claude Code itself and what a restart looks at: kept apart from the plugin commands.
    const eng = seen.engine
    const [exe = '', first = ''] = e.argv
    if (exe === 'claude' && first === '--version') return done(0, `${eng.installed} (Claude Code)\n`)
    if (exe === 'claude' && first === 'agents') return done(0, JSON.stringify(eng.agents))
    if (exe === 'claude' && first === 'update') {
      eng.runs.push('claude update')
      if (!eng.afterUpdate) return done(0, `Claude Code is up to date (${eng.installed})`)
      eng.installed = eng.afterUpdate
      return done(0, `Successfully updated to version ${eng.installed}`)
    }
    if (exe === 'tmux' && e.argv[1] !== '-S') return done(1, '', 'tmux called without its server')
    if (exe === 'tmux') return eng.panePid ? done(0, `${eng.panePid}\n`) : done(1, '', 'no server running')
    if (exe === 'ps') return done(0, e.argv[2] === 'tty=' ? `${eng.tty}\n` : ` ${eng.ppid}\n`)
    if (exe === 'sh') {
      if (String(e.argv[2]).startsWith('command -v')) return done(0, '/usr/local/bin/claude\n')
      eng.runs.push('helper')
      eng.launch = String(e.argv[2] ?? '')
      eng.script = String(e.argv[4] ?? '')
      return done(0)
    }
    await seen.onRun?.(_$, e.argv)
    seen.commands.push([...e.argv])
    const [, , verb = '', a = '', b = ''] = e.argv
    const failure = seen.fail.get(verb)
    if (failure !== undefined) return done(1, '', failure)
    if (verb === 'list') return done(0, JSON.stringify(seen.list))
    if (verb === 'marketplace' && a === 'add') {
      const name = b.split('/').pop()!
      const known = get(KNOWN)
      known[name] = { source: { source: 'github', repo: b }, installLocation: loc(name), lastUpdated: iso(clock.now()) }
      put(KNOWN, known)
      put(`${loc(name)}/.claude-plugin/marketplace.json`, { name, plugins: [{ name: 'shiny', source: './plugins/shiny' }] })
      put(`${loc(name)}/plugins/shiny/.claude-plugin/plugin.json`, { name: 'shiny', version: '1.0.0' })
      return done(0, `✔ Successfully added marketplace: ${name}`)
    }
    if (verb === 'marketplace' && a === 'update') {
      const known = get(KNOWN)
      known[b].lastUpdated = iso(clock.now())
      put(KNOWN, known)
      return done(0, `Successfully updated marketplace: ${b}`)
    }
    const at = a.lastIndexOf('@')
    const plugin = a.slice(0, at)
    const market = a.slice(at + 1)
    if (verb === 'update' || verb === 'install') {
      const offered = get(`${loc(market)}/.claude-plugin/marketplace.json`).plugins.find((p: { name: string }) => p.name === plugin)
      if (!offered) return done(1, '', `Plugin "${plugin}" not found in marketplace "${market}"`)
      const sha = typeof offered.source === 'string' ? SHA.market : offered.source.sha
      const version = offered.version ?? seen.versions[sha] ?? get(`${loc(market)}/${String(offered.source).replace('./', '')}/.claude-plugin/plugin.json`).version
      const installed = get(INSTALLED)
      installed.plugins[a] = [entry(market, plugin, version, sha)]
      put(INSTALLED, installed)
      if (verb === 'install') seen.enabled[a] = true
      return done(0, `✔ Successfully ${verb === 'install' ? 'installed' : 'updated'} plugin: ${a}`)
    }
    if (verb === 'enable' || verb === 'disable') {
      seen.enabled[a] = verb === 'enable'
      return done(0, `✔ Successfully ${verb}d plugin: ${a}`)
    }
    return done(2, '', `unknown command ${verb}`)
  })
  // /reload-plugins: the engine loads what is installed and enabled, and marks it.
  on('command.run', (_$, e) => {
    seen.slash.push(e.args ? `${e.command} ${e.args}` : e.command)
    if (e.command === 'reload-skills') {
      if (seen.skillsFail) throw new Error('not available')
      return { text: 'Reloaded skills: 3 added, 1 changed' }
    }
    if (e.command !== 'reload-plugins') return { text: '' }
    if (seen.reloadFails === 'reject') throw new Error('not available')
    if (seen.reloadFails) return { text: seen.reloadFails }
    if (!opts.noMarkers) {
      for (const [id, list] of Object.entries(get(INSTALLED).plugins as Record<string, { installPath: string }[]>)) {
        if (seen.enabled[id]) put(`${list[0]!.installPath}/.in_use/${PID}`, '{}')
      }
    }
    return { text: seen.reloadSays }
  })
  on('prompt.submit', (_$, e) => {
    seen.prompts.push(e.text)
    return { text: e.text, context: e.context }
  })
  on('turn.complete', () => ({ text: '' }) as never)
  on('tool.call', { tool: 'Read' }, () => ({ result: 'file content' }) as never)
  on('ui.toast', (_$, e) => {
    seen.toasts.push(String((e as unknown as { text: string }).text))
    return { value: undefined } as never
  })
  on('tool.register', (_$, e) => ({ value: { tool: `mcp__plugin-manager__${e.name}` } }) as never)
  on('command.register', (_$, e) => ({ value: { command: e.name } }) as never)
  on('session.start', () => ({ cwd: '/' }) as never)
  if (opts.pane) on('ui.open', () => ({ value: { isPlaced: true } }) as never)
  return { seen, clock }
}

const turn = { answer: '', durationMs: 1, isAborted: false, turnId: 't1', reason: 'answer' } as never

async function call($: Engine, tool: string, input: Record<string, unknown> = {}) {
  return $.tool.call({ tool: `mcp__plugin-manager__${tool}`, ...input } as never) as Promise<{ result?: unknown; deny?: string }>
}

async function command($: Engine, args: string) {
  return (await $.command.run({ command: 'plugin-manager', args } as never)) as { text?: string; context?: readonly string[] }
}

async function prompt($: Engine, text = 'go on'): Promise<readonly string[]> {
  return ((await $.prompt.submit({ text } as never)) as { context?: readonly string[] }).context ?? []
}

// Only what changes something: not the read-only `plugin list`.
function changes(seen: { commands: string[][] }): string[] {
  return seen.commands.filter(c => c[2] !== 'list').map(c => c.slice(1).join(' '))
}

describe('status', () => {
  test('says what is behind, what is loaded older than installed, and what several marketplaces offer', async ($, on) => {
    world(on)
    const text = String((await call($, 'status')).result)
    expect(text).toContain('Plugin manager – 3 marketplaces, 4 plugins installed')
    expect(text).toContain('▸ wemotion – github wemotion-gmbh/claude-plugins · updated 1 h 0 min ago · approved · 4 plugins, 3 installed')
    expect(text).toContain('└ Not installed: new-tool → mcp__plugin-manager__install')
    // Loaded older than installed: reload.
    expect(text).toContain('• ctm@wemotion – this session has 0.14.0 loaded, 0.16.0 is installed → mcp__plugin-manager__reload')
    // Installed commit is not the marketplace's: update.
    expect(text).toContain(`• limit-bars@wemotion – installed 0.5.0 (bb30187), the marketplace has 17ddf11 → mcp__plugin-manager__update`)
    // Behind in a marketplace that is not approved: the user's to do.
    expect(text).toContain('• frontend-design@claude-plugins-official – installed 1.1.1 (f8c5e7a), the marketplace has 1.2.0 → its marketplace is not approved: tell the user')
    expect(text).toContain('Needs attention (3)')
    // The same plugin elsewhere: which is active, and how the other one compares.
    expect(text).toContain('In several marketplaces (1)')
    expect(text).toContain('• ctm – active: wemotion 0.16.0 (968aeee) · also in alexcherrypi: 24eab38 – another commit; whether newer or older is not known locally')
    expect(text).toContain('Up to date (1): team-cockpit@wemotion 1.13.0')
    // No line starts with a space: Claude Code would shift it.
    expect(text.split('\n').some(l => l.startsWith(' '))).toBe(false)
  })

  test('a commit this machine had installed before is told as older or newer', async ($, on) => {
    world(on, { store: { seen: { ctm: { [SHA.ctm14]: '0.14.0' } } } })
    expect(String((await call($, 'status')).result)).toContain('also in alexcherrypi: 0.14.0 (24eab38) – older')
  })

  test('a newer version in another approved marketplace needs attention', async ($, on) => {
    world(on, { store: { seen: { ctm: { [SHA.ctm14]: '0.17.0' } } } })
    const text = String((await call($, 'status')).result)
    expect(text).toContain('• ctm – active: wemotion 0.16.0 (968aeee) · also in alexcherrypi: 0.17.0 (24eab38) – NEWER → mcp__plugin-manager__switch_source')
  })

  test('refresh=true fetches the approved marketplaces only, and shows other sources', async ($, on) => {
    const { seen } = world(on)
    seen.list = [
      { id: 'ctm@wemotion', version: '0.16.0', scope: 'user', enabled: true },
      { id: 'ctm@synced', version: 'unknown', scope: 'synced', enabled: true, notes: ['"ctm@synced" from claude.ai not loaded — "ctm@wemotion" on this machine has the same name and takes precedence'] },
      { id: 'cc-plugin-privacy@builtin', version: 'unknown', scope: 'user', enabled: true },
    ]
    const text = String((await call($, 'status', { refresh: true })).result)
    expect(changes(seen)).toEqual(['plugin marketplace update wemotion', 'plugin marketplace update alexcherrypi'])
    expect(text).toContain('wemotion: marketplace fetched')
    expect(text).toContain('Not fetched (not approved): claude-plugins-official')
    expect(text).toContain('updated 0 min ago')
    expect(text).toContain('• synced from claude.ai, not loaded – the plugin of the same name on this machine takes precedence (1): ctm')
    expect(text).not.toContain('builtin')
    // Every program is run by its argument vector, through the session's own executable.
    expect(seen.commands.every(c => c[0] === 'claude' && c[1] === 'plugin')).toBe(true)
  })

  test('nothing pending reads as such', async ($, on) => {
    world(on, { allCurrent: true })
    const text = String((await call($, 'status')).result)
    expect(text).toContain('Every installed plugin is on its marketplace\'s state and loaded.')
    expect(text).toContain('Up to date (4)')
  })

  test('without the engine\'s markers, what was installed at the last load counts as loaded', async ($, on) => {
    const { seen } = world(on, { noMarkers: true })
    await $.session.start({ cwd: '/' } as never)
    expect(String((await call($, 'status')).result)).not.toContain('loaded, ')
    await call($, 'update', { plugin: 'limit-bars' })
    const text = String((await call($, 'status')).result)
    expect(text).toContain('• limit-bars@wemotion – this session has 0.5.0 loaded, 0.6.0 is installed → mcp__plugin-manager__reload')
    // The person's own /reload-plugins loads it.
    await $.command.run({ command: 'reload-plugins', args: '' } as never)
    expect(String((await call($, 'status')).result)).not.toContain('limit-bars@wemotion – this session')
    void seen
  })
})

describe('approval', () => {
  test('Anthropic\'s marketplace is not approved by default, the others are', async ($, on) => {
    world(on)
    const text = String((await call($, 'status')).result)
    expect(text).toMatch(/▸ wemotion – .* · approved · /)
    expect(text).toMatch(/▸ alexcherrypi – .* · approved · /)
    expect(text).toContain('STALE (more than 1 d) · NOT approved – you may not install, update or switch from it (the user approves it with /plugin-manager allow claude-plugins-official)')
    // Nothing of it is offered for installing.
    expect(text).not.toContain('swift-lsp')
  })

  test('the user approves and blocks; the model is told', async ($, on) => {
    const { seen } = world(on)
    expect((await call($, 'update', { plugin: 'frontend-design' })).deny).toContain('claude-plugins-official is not approved')
    expect((await call($, 'install', { plugin: 'swift-lsp@claude-plugins-official' })).deny).toContain('/plugin-manager allow claude-plugins-official')
    expect(changes(seen)).toEqual([])

    const allowed = await command($, 'allow claude-plugins-official')
    expect(allowed.text).toBe('The model may now install, update and switch plugins from claude-plugins-official.')
    expect(allowed.context?.[0]).toContain('the marketplace claude-plugins-official is approved now')
    expect(String((await call($, 'status')).result)).toContain('approved (set with /plugin-manager allow)')
    expect((await call($, 'install', { plugin: 'swift-lsp@claude-plugins-official' })).deny).toBeUndefined()
    expect(changes(seen)).toEqual(['plugin install swift-lsp@claude-plugins-official'])

    const blocked = await command($, 'block wemotion')
    expect(blocked.context?.[0]).toContain('the marketplace wemotion is NOT approved any more')
    expect((await call($, 'update', { marketplace: 'wemotion' })).deny).toContain('wemotion is not approved')
    expect((await call($, 'switch_source', { plugin: 'ctm', marketplace: 'wemotion' })).deny).toContain('wemotion is not approved')
    expect(await command($, 'allow nope')).toEqual({ text: 'No marketplace "nope" (known: wemotion, alexcherrypi, claude-plugins-official).' })
  })

  test('the option names what is not approved by default', { options: { defaultBlocked: 'alexcherrypi/*' } }, async ($, on) => {
    world(on)
    const text = String((await call($, 'status')).result)
    expect(text).toMatch(/▸ alexcherrypi – .* NOT approved/)
    expect(text).toMatch(/▸ claude-plugins-official – .* · approved · /)
  })

  test('with changes by the model turned off it can only look and reload', { options: { allowModelChanges: false } }, async ($, on) => {
    const { seen } = world(on)
    expect((await call($, 'update', { all: true })).deny).toContain('allowModelChanges')
    expect((await call($, 'install', { plugin: 'new-tool' })).deny).toContain('allowModelChanges')
    expect((await call($, 'switch_source', { plugin: 'ctm', marketplace: 'alexcherrypi' })).deny).toContain('allowModelChanges')
    expect(String((await call($, 'status')).result)).toContain('you can look and reload')
    expect(changes(seen)).toEqual([])
  })
})

describe('update', () => {
  test('one plugin: fetches its marketplace, updates it, says what to do next', async ($, on) => {
    const { seen } = world(on)
    const text = String((await call($, 'update', { plugin: 'limit-bars@wemotion' })).result)
    expect(changes(seen)).toEqual(['plugin marketplace update wemotion', 'plugin update limit-bars@wemotion'])
    expect(text).toContain('wemotion: marketplace fetched')
    expect(text).toContain('limit-bars@wemotion: 0.5.0 (bb30187) → 0.6.0 (17ddf11)')
    expect(text).toContain('Installed, not loaded in this session yet: limit-bars@wemotion 0.6.0. Call mcp__plugin-manager__reload when you can end your turn')
    expect(seen.toasts).toEqual(['Plugin manager: the model updated limit-bars@wemotion'])
  })

  test('all: the approved marketplaces\' plugins that are behind, the others skipped and named', async ($, on) => {
    const { seen } = world(on)
    const text = String((await call($, 'update', { all: true })).result)
    expect(changes(seen)).toEqual(['plugin marketplace update wemotion', 'plugin update limit-bars@wemotion'])
    expect(text).toContain('frontend-design: skipped – claude-plugins-official is not approved')
    expect(text).toContain('ctm@wemotion: already current (0.16.0 (968aeee))')
    expect(text).toContain('team-cockpit@wemotion: already current (1.13.0 (1d7b817))')
    // ctm is current but still loaded as 0.14.0: the reload is named too.
    expect(text).toContain('not loaded in this session yet: ctm@wemotion 0.16.0, limit-bars@wemotion 0.6.0')
  })

  test('a failure is told with what the CLI said', async ($, on) => {
    const { seen } = world(on)
    seen.fail.set('update', 'fatal: could not read from remote repository')
    const text = String((await call($, 'update', { marketplace: 'wemotion' })).result)
    expect(text).toContain('limit-bars@wemotion: FAILED – fatal: could not read from remote repository')
    expect(seen.toasts).toEqual([])
  })

  test('names that are no names never reach the CLI', async ($, on) => {
    const { seen } = world(on)
    expect((await call($, 'update', { plugin: '--force@wemotion' })).deny).toContain('not a plugin name')
    expect((await call($, 'update', { plugin: 'ctm; rm -rf ~' })).deny).toContain('not a plugin name')
    expect((await call($, 'install', { plugin: '../x@wemotion' })).deny).toContain('not a plugin name')
    expect((await call($, 'switch_source', { plugin: 'ctm', marketplace: '-y' })).deny).toContain('letters, digits')
    expect((await call($, 'update', {})).deny).toContain('exactly one')
    expect((await call($, 'update', { plugin: 'nope' })).deny).toContain('not installed')
    expect(seen.commands).toEqual([])
  })

  test('the user\'s own update is not held back by the approval, when they name it', async ($, on) => {
    const { seen } = world(on)
    const all = await command($, 'update')
    expect(all.text).toContain('frontend-design: skipped – claude-plugins-official is not approved')
    expect(all.context?.[0]).toContain('The user updated plugins with /plugin-manager update: limit-bars@wemotion')
    const one = await command($, 'update frontend-design')
    expect(one.text).toContain('frontend-design@claude-plugins-official: 1.1.1 (f8c5e7a) → 1.2.0 (1d7b817)')
    expect(changes(seen)).toContain('plugin update frontend-design@claude-plugins-official')
  })
})

describe('install', () => {
  test('installs from the one approved marketplace that offers it', async ($, on) => {
    const { seen } = world(on)
    const text = String((await call($, 'install', { plugin: 'new-tool' })).result)
    expect(changes(seen)).toEqual(['plugin install new-tool@wemotion'])
    expect(text).toContain('Installed new-tool@wemotion 0.1.0')
    expect(text).toContain('call mcp__plugin-manager__reload')
    expect(seen.toasts).toEqual(['Plugin manager: the model installed new-tool@wemotion'])
    // Installed, enabled, never loaded: status asks for the reload.
    expect(String((await call($, 'status')).result)).toContain('• new-tool@wemotion – 0.1.0 is installed, but not loaded in this session → mcp__plugin-manager__reload')
  })

  test('refuses what no marketplace offers, what is not approved, and a second source', async ($, on) => {
    const { seen } = world(on)
    expect((await call($, 'install', { plugin: 'nope' })).deny).toContain('no known marketplace offers "nope"')
    expect((await call($, 'install', { plugin: 'swift-lsp' })).deny).toContain('claude-plugins-official is not approved')
    expect((await call($, 'install', { plugin: 'ctm@nowhere' })).deny).toContain('Adding a marketplace is the user\'s to do')
    expect((await call($, 'install', { plugin: 'ctm@alexcherrypi' })).deny).toContain('already active from wemotion (ctm@wemotion). mcp__plugin-manager__switch_source moves it')
    expect(String((await call($, 'install', { plugin: 'ctm@wemotion' })).result)).toContain('already installed and enabled')
    expect(changes(seen)).toEqual([])
  })

  test('a scope other than user is passed on', async ($, on) => {
    const { seen } = world(on)
    await call($, 'install', { plugin: 'new-tool@wemotion', scope: 'project' })
    expect(changes(seen)).toEqual(['plugin install new-tool@wemotion --scope project'])
  })
})

describe('switch_source', () => {
  test('installs the plugin from the other marketplace, then disables the source active so far', async ($, on) => {
    const { seen } = world(on)
    const text = String((await call($, 'switch_source', { plugin: 'ctm', marketplace: 'alexcherrypi' })).result)
    expect(changes(seen)).toEqual(['plugin install ctm@alexcherrypi', 'plugin disable ctm@wemotion'])
    expect(text).toContain('ctm now comes from alexcherrypi (0.14.0 (24eab38)): installed ctm@alexcherrypi, disabled ctm@wemotion (still installed).')
    expect(text).toContain('call mcp__plugin-manager__reload')
    expect(seen.toasts).toEqual(['Plugin manager: the model switched ctm to alexcherrypi'])
    const status = String((await call($, 'status')).result)
    expect(status).toContain('• ctm – active: alexcherrypi 0.14.0 (24eab38) · also in wemotion: 0.16.0 (968aeee) – NEWER, installed, disabled')
    // And back: both are installed now, so it is enable and disable.
    seen.commands.length = 0
    await call($, 'switch_source', { plugin: 'ctm', marketplace: 'wemotion' })
    expect(changes(seen)).toEqual(['plugin enable ctm@wemotion', 'plugin disable ctm@alexcherrypi'])
  })

  test('where the new source cannot be installed, the old one stays', async ($, on) => {
    const { seen } = world(on)
    seen.fail.set('install', 'network unreachable')
    const r = await call($, 'switch_source', { plugin: 'ctm', marketplace: 'alexcherrypi' })
    expect(r.deny).toContain('installing ctm@alexcherrypi failed – network unreachable. Nothing was changed: ctm@wemotion stays active.')
    expect(changes(seen)).toEqual(['plugin install ctm@alexcherrypi'])
    expect(seen.enabled['ctm@wemotion']).toBe(true)
  })

  test('refuses a marketplace that does not offer it, and says when nothing is to do', async ($, on) => {
    const { seen } = world(on)
    expect((await call($, 'switch_source', { plugin: 'limit-bars', marketplace: 'alexcherrypi' })).deny).toContain('alexcherrypi does not offer "limit-bars"')
    expect(String((await call($, 'switch_source', { plugin: 'ctm', marketplace: 'wemotion' })).result)).toContain('already active from wemotion alone')
    expect(changes(seen)).toEqual([])
  })
})

describe('notes', () => {
  test('the user\'s note shows in the status, and the model is told at once', async ($, on) => {
    world(on)
    const r = await command($, 'note wemotion keep every plugin from here installed and current')
    expect(r.text).toBe('Note on wemotion: keep every plugin from here installed and current')
    expect(r.context?.[0]).toContain('the note on the marketplace wemotion is now: keep every plugin from here installed and current')
    expect(r.context?.[0]).toContain('follow it')
    expect(String((await call($, 'status')).result)).toContain('└ Note (by the user): keep every plugin from here installed and current')
    expect(String((await call($, 'note', { marketplace: 'wemotion' })).result)).toBe('wemotion – Note (by the user): keep every plugin from here installed and current')
    expect((await command($, 'note wemotion')).text).toBe('Note on wemotion: keep every plugin from here installed and current')
    expect((await command($, 'note wemotion -')).text).toBe('Note on wemotion removed.')
    expect((await command($, 'note wemotion')).text).toContain('wemotion has no note.')
    expect(String((await call($, 'note', { marketplace: 'wemotion' })).result)).toBe('wemotion has no note.')
  })

  test('a note the model sets is marked as its own, and the user is told', async ($, on) => {
    const { seen } = world(on)
    expect(String((await call($, 'note', { marketplace: 'alexcherrypi', text: 'dev builds\nask first' })).result)).toBe('Note on alexcherrypi set: dev builds · ask first')
    expect(seen.toasts).toEqual(['Plugin manager: the model set the note on alexcherrypi: dev builds · ask first'])
    expect(String((await call($, 'status')).result)).toContain('└ Note (by a model): dev builds · ask first')
    expect((await command($, 'status')).text).toContain('└ Note (by a model): dev builds · ask first')
    expect((await call($, 'note', { marketplace: 'nope', text: 'x' })).deny).toContain('no marketplace "nope"')
  })

  test('notes and approvals are kept across sessions', async ($, on) => {
    world(on, { store: { marketplaces: { wemotion: { note: 'all installed', noteBy: 'user' }, 'claude-plugins-official': { allow: true } } } })
    const text = String((await call($, 'status')).result)
    expect(text).toContain('└ Note (by the user): all installed')
    expect(text).toMatch(/▸ claude-plugins-official – .* approved \(set with \/plugin-manager allow\)/)
  })
})

describe('hints', () => {
  test('the first prompt carries what is pending; the same is not said again before the interval', async ($, on) => {
    const { clock } = world(on, { store: { marketplaces: { wemotion: { note: 'keep every plugin installed', noteBy: 'user' } } } })
    const first = await prompt($)
    expect(first).toHaveLength(1)
    expect(first[0]).toContain('[Plugin manager · read from local files, no network]')
    expect(first[0]).toContain('- Reload pending – another version is installed than this session has loaded: ctm (loaded 0.14.0, installed 0.16.0). mcp__plugin-manager__reload')
    expect(first[0]).toContain('- Behind their marketplace: limit-bars@wemotion (installed 0.5.0 (bb30187), marketplace 17ddf11). mcp__plugin-manager__update')
    expect(first[0]).toContain('- Not installed from wemotion: new-tool. Its Note (by the user): keep every plugin installed')
    // The marketplace that is not approved is the user's: neither its age nor its plugin is hinted.
    expect(first[0]).not.toContain('claude-plugins-official')
    expect(first[0]).not.toContain('frontend-design')

    await clock.advance(10 * MINUTE)
    expect(await prompt($)).toHaveLength(0)
    expect(((await $.tool.call({ tool: 'Read', file_path: 'x' } as never)) as { context?: unknown }).context).toBeUndefined()

    // After the interval: one line on a tool result, and that is it again.
    await clock.advance(51 * MINUTE)
    const r = (await $.tool.call({ tool: 'Read', file_path: 'x' } as never)) as { context?: string[] }
    expect(r.context).toHaveLength(1)
    expect(r.context![0]).toMatch(/^\[Plugin manager\] reload pending: ctm \(loaded 0\.14\.0, installed 0\.16\.0\) · behind their marketplace: limit-bars@wemotion · not installed: new-tool \(wemotion, see its note\) – /)
    expect(r.context![0]).not.toContain('\n')
    expect(((await $.tool.call({ tool: 'Read', file_path: 'x' } as never)) as { context?: unknown }).context).toBeUndefined()
    expect(await prompt($)).toHaveLength(0)
  })

  test('nothing pending, no hint', async ($, on) => {
    const { clock } = world(on, { allCurrent: true })
    expect(await prompt($)).toHaveLength(0)
    await clock.advance(2 * HOUR)
    expect(((await $.tool.call({ tool: 'Read', file_path: 'x' } as never)) as { context?: unknown }).context).toBeUndefined()
  })

  test('a marketplace not updated for longer than the option says is named', { options: { staleDays: 0.05 } }, async ($, on) => {
    world(on, { allCurrent: true })
    const first = await prompt($)
    expect(first[0]).toContain('- Marketplaces not updated for more than 0.05 d: alexcherrypi (2 h 0 min). mcp__plugin-manager__status with refresh=true fetches them.')
    expect(first[0]).not.toContain('wemotion (')
  })

  test('an update made elsewhere is noticed at the next prompt, not an interval later', async ($, on) => {
    const { seen, clock } = world(on, { allCurrent: true })
    expect(await prompt($)).toHaveLength(0)
    await clock.advance(5 * MINUTE)
    // Another session updates limit-bars: installed_plugins.json changes.
    const installed = seen.get(INSTALLED)
    installed.plugins['limit-bars@wemotion'][0].installPath = seen.cache('wemotion', 'limit-bars', '0.6.0')
    installed.plugins['limit-bars@wemotion'][0].version = '0.6.0'
    seen.put(INSTALLED, installed)
    const hint = await prompt($)
    expect(hint[0]).toContain('limit-bars (loaded 0.5.0, installed 0.6.0)')
  })

  test('subagents, the plugin\'s own tools and its own prompts get none; 0 turns them off', async ($, on) => {
    world(on)
    expect(((await $.tool.call({ tool: 'Read', file_path: 'x', agentId: 'a1' } as never)) as { context?: unknown }).context).toBeUndefined()
    expect(((await $.prompt.submit({ text: 'resume', origin: { kind: 'plugin', name: 'ctm' } } as never)) as { context?: unknown }).context).toBeUndefined()
    // The status the model read is the hint: the next prompt does not repeat it.
    await call($, 'status')
    expect(await prompt($)).toHaveLength(0)
  })

  test('hintIntervalMinutes 0 turns the hints off', { options: { hintIntervalMinutes: 0 } }, async ($, on) => {
    world(on)
    expect(await prompt($)).toHaveLength(0)
  })
})

describe('reload', () => {
  test('runs /reload-plugins after the turn and sends the resume prompt with what is loaded', async ($, on) => {
    const { seen, clock } = world(on)
    const r = await call($, 'reload', { resumePrompt: 'Go on with step 4.' })
    expect(String(r.result)).toContain('/reload-plugins runs once this turn has ended')
    expect(seen.slash).toEqual([])

    await $.turn.complete(turn)
    await clock.advance(2_000)
    expect(seen.slash).toEqual(['reload-plugins'])
    expect(seen.prompts).toHaveLength(1)
    expect(seen.prompts[0]).toContain('[Plugin manager] /reload-plugins ran as you scheduled. The engine answered: "Reloaded: 4 plugins · 0 errors"')
    expect(seen.prompts[0]).toContain('Now loaded: ctm@wemotion 0.16.0 (was 0.14.0).')
    expect(seen.prompts[0]).toContain('Every enabled plugin is loaded in its installed version.')
    expect(seen.prompts[0]).toContain('--- Your resume prompt ---\nGo on with step 4.')
    // Once: a later turn end reloads nothing.
    await $.turn.complete(turn)
    await clock.advance(2_000)
    expect(seen.slash).toEqual(['reload-plugins'])
  })

  test('without the engine\'s markers, a scheduled reload counts what is installed then as loaded', async ($, on) => {
    const { seen, clock } = world(on, { noMarkers: true })
    await $.session.start({ cwd: '/' } as never)
    await call($, 'update', { plugin: 'limit-bars' })
    await call($, 'reload')
    await $.turn.complete(turn)
    await clock.advance(2_000)
    expect(seen.slash).toEqual(['reload-plugins'])
    expect(seen.prompts[0]).not.toContain('Still not loaded as installed')
    expect(String((await call($, 'status')).result)).not.toContain('limit-bars@wemotion – this session')
  })

  test('a reload the engine does not do is told with its answer and what is still not loaded', async ($, on) => {
    const { seen, clock } = world(on)
    seen.reloadFails = "/reload-plugins isn't available over a remote connection in this session."
    await call($, 'reload')
    await $.turn.complete(turn)
    await clock.advance(2_000)
    expect(seen.prompts[0]).toContain('The engine answered: "/reload-plugins isn\'t available over a remote connection in this session."')
    expect(seen.prompts[0]).toContain('Still not loaded as installed: ctm (loaded 0.14.0, installed 0.16.0)')
    expect(seen.prompts[0]).not.toContain('Every enabled plugin is loaded')
    expect(seen.prompts[0]).toContain('Carry on with your task where you left off')
  })

  test('a reload the engine refuses is told as failed, with the resume prompt', async ($, on) => {
    const { seen, clock } = world(on)
    seen.reloadFails = 'reject'
    await call($, 'reload', { resumePrompt: 'Go on.' })
    await $.turn.complete(turn)
    await clock.advance(2_000)
    expect(seen.prompts[0]).toContain('[Plugin manager] The plugin reload you scheduled failed (/reload-plugins: ')
    expect(seen.prompts[0]).toContain('--- Your resume prompt ---\nGo on.')
    expect(seen.toasts[0]).toContain('plugin reload failed')
  })

  test('what=skills runs /reload-skills alone and passes on what the engine answered', async ($, on) => {
    const { seen, clock } = world(on)
    const r = await call($, 'reload', { what: 'skills' })
    expect(String(r.result)).toContain('Scheduled: /reload-skills runs once this turn has ended')
    await $.turn.complete(turn)
    await clock.advance(2_000)
    expect(seen.slash).toEqual(['reload-skills'])
    expect(seen.prompts[0]).toContain('[Plugin manager] /reload-skills ran as you scheduled. The engine answered: "Reloaded skills: 3 added, 1 changed"')
    // Nothing about plugins: they were not reloaded.
    expect(seen.prompts[0]).not.toContain('Still not loaded as installed')
    expect(seen.prompts[0]).not.toContain('Every enabled plugin')
    expect(seen.prompts[0]).toContain('now with the reloaded skills.')
  })

  test('what=both runs the skills first, then the plugins; a skill reload that fails is told', async ($, on) => {
    const { seen, clock } = world(on)
    const r = await call($, 'reload', { what: 'both', resumePrompt: 'Go on.' })
    expect(String(r.result)).toContain('Scheduled: /reload-skills and /reload-plugins run once this turn has ended')
    await $.turn.complete(turn)
    await clock.advance(2_000)
    expect(seen.slash).toEqual(['reload-skills', 'reload-plugins'])
    expect(seen.prompts[0]).toContain('/reload-skills ran as you scheduled.')
    expect(seen.prompts[0]).toContain('/reload-plugins ran as you scheduled.')
    expect(seen.prompts[0]).toContain('Now loaded: ctm@wemotion 0.16.0 (was 0.14.0).')

    seen.skillsFail = true
    await call($, 'reload', { what: 'skills' })
    await $.turn.complete(turn)
    await clock.advance(2_000)
    expect(seen.prompts[1]).toContain('[Plugin manager] The skill reload you scheduled failed (/reload-skills: ')
    expect(seen.toasts.join(' | ')).toContain('skill reload failed')
    // An unknown value is refused, nothing is scheduled.
    expect((await call($, 'reload', { what: 'everything' })).deny).toContain('"plugins", "skills" or "both"')
  })

  test('an interrupted turn drops it; a subagent cannot schedule one', async ($, on) => {
    const { seen, clock } = world(on)
    expect((await call($, 'reload', { agentId: 'a1' })).deny).toContain('only the main agent')
    await call($, 'reload', { resumePrompt: 'x' })
    await $.turn.complete({ ...(turn as object), isAborted: true, reason: 'aborted' } as never)
    await clock.advance(5_000)
    expect(seen.slash).toEqual([])
    expect(seen.prompts).toEqual([])
    expect(seen.toasts).toEqual(['Plugin manager: scheduled reload dropped (turn interrupted)'])
  })

  test('a subagent\'s turn end does not start it', async ($, on) => {
    const { seen, clock } = world(on)
    await call($, 'reload')
    await $.turn.complete({ ...(turn as object), agentId: 'a1' } as never)
    await clock.advance(5_000)
    expect(seen.slash).toEqual([])
    await $.turn.complete(turn)
    await clock.advance(2_000)
    expect(seen.slash).toEqual(['reload-plugins'])
  })

  test('a fresh copy of the module – the reload replaced this plugin too – still sends the resume prompt, once', async ($, on) => {
    const { seen, clock } = world(on)
    // What the previous copy kept before /reload-plugins replaced it.
    const cell = { value: { session: 'sess-1', resumePrompt: 'Go on with step 7.', at: NOW - 3_000, stage: 'running' } as unknown, version: 3 }
    on('state.get', (_$, e, next) => ((e as unknown as { key: string }).key === 'reload' ? ({ value: { ...cell } } as never) : next(e)))
    on('state.set', (_$, e, next) => {
      const s = e as unknown as { key: string; value: unknown; options?: { ifVersion?: number } }
      if (s.key !== 'reload') return next(e)
      if (s.options?.ifVersion !== undefined && s.options.ifVersion !== cell.version) return { value: { isSet: false, version: cell.version } } as never
      cell.value = s.value
      cell.version += 1
      return { value: { isSet: true, version: cell.version } } as never
    })
    await $.session.start({ cwd: '/' } as never)
    expect(seen.prompts).toEqual([])
    await clock.advance(6_000)
    expect(seen.prompts).toHaveLength(1)
    expect(seen.prompts[0]).toContain('--- Your resume prompt ---\nGo on with step 7.')
    expect(cell.value).toBeNull()
    // The engine raising session.start once more sends nothing again.
    await $.session.start({ cwd: '/' } as never)
    await clock.advance(6_000)
    expect(seen.prompts).toHaveLength(1)
  })
})

describe('/plugin-manager', () => {
  test('the overview, in the person\'s language', async ($, on) => {
    world(on, { env: { LANG: 'de_DE.UTF-8' } })
    await $.session.start({ cwd: '/' } as never)
    const text = String((await command($, '')).text)
    expect(text).toContain('Plugin-Manager – 3 Marketplaces, 4 Plugins installiert')
    expect(text).toContain('vor 1 Std. 0 Min. aktualisiert · freigegeben · 4 Plugins, 3 installiert')
    expect(text).toContain('VERALTET (älter als 1 T.) · NICHT freigegeben')
    expect(text).toContain('• ctm@wemotion – diese Sitzung hat 0.14.0 geladen, installiert ist 0.16.0 → /reload-plugins')
    expect(text).toContain('• limit-bars@wemotion – installiert 0.5.0 (bb30187), der Marketplace hat 17ddf11 → /plugin-manager update limit-bars@wemotion')
    expect(text).not.toContain('mcp__')
    expect(String((await command($, 'help')).text)).toContain('Aufruf: /plugin-manager')
    // What the model reads stays English.
    expect(String((await call($, 'status')).result)).toContain('Needs attention (3)')
  })

  test('refresh fetches the approved marketplaces; where says what is read', async ($, on) => {
    const { seen } = world(on)
    const text = String((await command($, 'refresh')).text)
    expect(changes(seen)).toEqual(['plugin marketplace update wemotion', 'plugin marketplace update alexcherrypi'])
    expect(text).toContain('wemotion: marketplace fetched')
    const where = String((await command($, 'where')).text)
    expect(where).toContain('Claude Code\'s plugin folder: /home/u/.claude/plugins')
    expect(where).toContain('known_marketplaces.json: read · installed_plugins.json: read')
    expect(where).toContain('Changes run through: claude plugin …')
    expect(where).toContain('This session\'s process: 4242')
    expect(where).toContain('read from the engine\'s in-use markers')
    expect(where).toContain('at most every 60 min · a marketplace is stale after 1 d')
  })

  test('the session\'s own executable runs the CLI, or the one the option names', { options: { claudePath: '/opt/claude/bin/claude' } }, async ($, on) => {
    const { seen } = world(on, { env: { CLAUDE_CODE_EXECPATH: '/versions/2.1.332' } })
    await call($, 'update', { plugin: 'limit-bars' })
    expect(seen.commands.every(c => c[0] === '/opt/claude/bin/claude')).toBe(true)
  })
})

describe('adding a marketplace', () => {
  test('one the model adds is not approved until the user approves it', async ($, on) => {
    const { seen } = world(on, { pane: true })
    await $.session.start({ cwd: '/' } as never)
    expect((await call($, 'add_marketplace', { source: '--help' })).deny).toMatch(/is not a source this plugin accepts/)
    expect((await call($, 'add_marketplace', { source: 'wemotion-gmbh/claude-plugins' })).result).toMatch(/already configured as the marketplace wemotion/)
    expect(changes(seen)).toEqual([])

    const r = await call($, 'add_marketplace', { source: 'acme/tools' })
    expect(String(r.result)).toMatch(/Marketplace tools added \(acme\/tools\): it offers 1 plugin\. It is NOT approved for you yet/)
    expect(changes(seen)).toEqual(['plugin marketplace add acme/tools'])
    expect(seen.toasts.join('\n')).toContain('the model added the marketplace tools (acme/tools). Not approved yet')
    expect((await call($, 'install', { plugin: 'shiny@tools' })).deny).toMatch(/tools is not approved/)
    expect(String((await command($, 'status')).text)).toContain('NOT approved yet – a model added it')

    expect(String((await command($, 'allow tools')).text)).toContain('may now install')
    expect(String((await call($, 'install', { plugin: 'shiny@tools' })).result)).toContain('Installed shiny@tools')
  })

  test('the user adds one with /plugin-manager add or in the pane; it follows the default', async ($, on) => {
    const { seen } = world(on, { pane: true })
    await $.session.start({ cwd: '/' } as never)
    const r = await command($, 'add https://github.com/acme/tools.git')
    expect(r.text).toContain('Marketplace tools added')
    expect(r.context?.[0]).toContain('The user added the marketplace tools')
    expect(changes(seen)).toEqual(['plugin marketplace add https://github.com/acme/tools'])
    expect(String((await call($, 'install', { plugin: 'shiny' })).result)).toContain('Installed shiny@tools')
    expect(String((await command($, 'add acme/tools; rm -rf x')).text)).toContain('is not a source this plugin accepts')
  })

  test('the option turns it off for the model', { options: { modelAddsMarketplaces: false } }, async ($, on) => {
    const { seen } = world(on)
    expect((await call($, 'add_marketplace', { source: 'acme/tools' })).deny).toMatch(/turned off adding marketplaces/)
    expect(changes(seen)).toEqual([])
  })
})

describe('the pane: the marketplaces, then one of them', () => {
  const PANE = {
    plugin: 'plugin-manager',
    component: 'Pane',
    requestId: 'plugin-manager',
    surface: 'terminal',
    props: { title: 'Plugins', isFocused: true, bodyColumns: 100, placement: 'dock', scroll: { offset: 0, bodyRows: 30 }, view: {} },
  } as const
  type Found = { text?: string } | undefined

  test('/plugin-manager opens it; a row opens the marketplace, where approval and note are changed', async ($, on) => {
    const { seen } = world(on, { pane: true })
    await $.session.start({ cwd: '/' } as never)
    expect(String((await command($, '')).text)).toContain('Plugin manager opened')
    const ui = await $.ui.mount(PANE as never)
    const button = async (key: string) => (await ui.find({ type: 'Button', key } as never)) as Found

    // The list: every marketplace with what is pending, and nothing to change yet.
    expect((await button('market:wemotion'))?.text).toMatch(/wemotion .*3\/4 installed.*1 behind.*1 need a reload.*1 missing/)
    expect(await ui.find({ type: 'Text', text: /not approved for the model.*stale/ } as never)).toBeTruthy()
    expect(await button('allow:wemotion')).toBeUndefined()

    // A marketplace's page: its plugins, each with its state.
    await ui.press({ key: 'market:wemotion' } as never)
    expect(await button('market:wemotion')).toBeUndefined()
    expect(await ui.find({ type: 'Text', text: /↑ limit-bars .*0\.5\.0 \(bb30187\) → 17ddf11/ } as never)).toBeTruthy()
    expect(await ui.find({ type: 'Text', text: /⟳ ctm .*installed, not loaded yet/ } as never)).toBeTruthy()
    expect(await ui.find({ type: 'Text', text: /\+ new-tool .*not installed/ } as never)).toBeTruthy()

    // Approval is one press; the model hears of it.
    expect((await button('allow:wemotion'))?.text).toMatch(/Model may install and update from here: yes/)
    await ui.press({ key: 'allow:wemotion' } as never)
    expect((await button('allow:wemotion'))?.text).toMatch(/from here: no/)
    expect((await call($, 'update', { marketplace: 'wemotion' })).deny).toMatch(/wemotion is not approved/)
    await ui.press({ key: 'allow:wemotion' } as never)

    // The note is a field of the page.
    await (ui as unknown as { input: (a: unknown) => Promise<unknown> }).input({ key: 'note:wemotion', text: 'keep everything installed and current' } as never)
    expect(String((await call($, 'note', { marketplace: 'wemotion' })).result)).toContain('Note (by the user): keep everything installed and current')
    expect(await ui.find({ type: 'Text', text: /Note \(by you\): keep everything installed and current/ } as never)).toBeTruthy()

    // Nothing ran the CLI so far; the install button does, for what is missing.
    expect(changes(seen)).toEqual([])
    await ui.press({ key: 'install:wemotion' } as never)
    expect(changes(seen)).toEqual(['plugin install new-tool@wemotion'])
    expect(await button('install:wemotion')).toBeUndefined()

    await ui.press({ key: 'back' } as never)
    expect((await button('market:wemotion'))?.text).toMatch(/4\/4 installed/)

    // The list reloads the skills in one press and says what the engine answered.
    expect((await button('reload-skills'))?.text).toMatch(/Reload skills/)
    await ui.press({ key: 'reload-skills' } as never)
    expect(seen.slash).toContain('reload-skills')
    expect(seen.toasts.join(' | ')).toContain('Reloaded skills: 3 added, 1 changed')
    await ui.unmount()
  })

  test('the person updates a marketplace from its page, also one the model may not touch', async ($, on) => {
    const { seen } = world(on, { pane: true })
    await $.session.start({ cwd: '/' } as never)
    await command($, 'pane wemotion')
    const ui = await $.ui.mount(PANE as never)
    await ui.press({ key: 'update:wemotion' } as never)
    expect(changes(seen)).toEqual(['plugin marketplace update wemotion', 'plugin update limit-bars@wemotion'])
    expect(await ui.find({ type: 'Text', text: /↑ limit-bars/ } as never)).toBeFalsy()
    expect(String((await command($, 'pane nowhere')).text)).toContain('No marketplace "nowhere"')
    await ui.unmount()
  })

  test('it says which step runs, on what, and how the action ended; a tool does not wait behind it', async ($, on) => {
    const { seen } = world(on, { pane: true })
    // While the CLI runs: what the pane says, and what a tool of the model's answers.
    const during: string[] = []
    const denied: string[] = []
    let ui: Awaited<ReturnType<typeof $.ui.mount>> | null = null
    seen.onRun = async (_inner, argv) => {
      if (!ui || (argv[2] !== 'update' && argv[2] !== 'marketplace')) return
      const line = (await ui.find({ type: 'Text', text: /…$/ } as never)) as Found | undefined
      const row = (await ui.find({ type: 'Button', key: 'market:wemotion' } as never)) as Found | undefined
      during.push(`${line?.text ?? '-'} | ${row?.text ?? '-'}`)
      denied.push(String((await call($, 'update', { all: true })).deny))
    }
    await $.session.start({ cwd: '/' } as never)
    await command($, '')
    ui = await $.ui.mount(PANE as never)
    expect(await ui.find({ type: 'Text', text: /^Nothing is running\.$/ } as never)).toBeTruthy()
    await ui.press({ key: 'update-all' } as never)
    // The line names the step, the row of the marketplace it runs on carries the moving mark.
    expect(during[0]).toMatch(/^[⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏] Fetching the marketplace wemotion … \| wemotion .* [⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏]$/)
    expect(during[1]).toMatch(/Updating limit-bars@wemotion.* … \| wemotion .* [⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏]$/)
    expect(denied[0]).toContain('another change is running right now (Fetching the marketplace wemotion)')
    // Nothing of the tool's ran: the person's update alone.
    expect(changes(seen)).toEqual(['plugin marketplace update wemotion', 'plugin update limit-bars@wemotion'])
    // Afterwards the step is gone and the line says how it ended.
    const line = (await ui.find({ type: 'Text', text: /^[✓✗] / } as never)) as Found
    expect(line?.text).toMatch(/^✓ .*limit-bars@wemotion/)
    expect(await ui.find({ type: 'Text', text: /^Nothing is running\.$/ } as never)).toBeUndefined()
    expect(String((await call($, 'update', { all: true })).result)).toBeTruthy()
    await ui.unmount()
  })

  test('German', async ($, on) => {
    world(on, { pane: true, env: { LANG: 'de_DE.UTF-8' } })
    await $.session.start({ cwd: '/' } as never)
    expect(String((await command($, '')).text)).toContain('Plugin-Manager geöffnet')
    const ui = await $.ui.mount(PANE as never)
    expect(((await ui.find({ type: 'Button', key: 'market:wemotion' } as never)) as Found)?.text).toMatch(/3\/4 installiert.*1 veraltet/)
    expect(await ui.find({ type: 'Text', text: /für die KI nicht freigegeben/ } as never)).toBeTruthy()
    await ui.unmount()
  })
})

describe('the briefing', () => {
  test('is a section of the system prompt', async ($, on) => {
    world(on)
    on('prompt.compose', () => ({ sections: [{ id: 'intro', text: 'You are Claude.', scope: 'shared' }] }) as never)
    const r = await $.prompt.compose({ model: 'm', promptModel: 'm', surfaces: [], tools: [], outputStyle: null, traits: [] } as never)
    const mine = r.sections.find(s => s.id === 'plugin-manager:info')
    expect(mine?.text).toContain('A marketplace that is NOT approved is off limits')
    expect(mine?.text).toContain('note is the user\'s instruction')
    expect(mine?.text).toContain('when your turn ends (never mid-turn)')
  })
})

describe('accounts and their libraries', () => {
  const ORG_A = 'aaaaaaaa-0000-0000-0000-000000000001'
  const ACC_A = 'aaaaaaaa-0000-0000-0000-00000000000a'
  const ORG_B = 'bbbbbbbb-0000-0000-0000-000000000002'
  const ACC_B = 'bbbbbbbb-0000-0000-0000-00000000000b'
  const CONFIG = '/home/u/.claude.json'
  const login = (org: string, account: string, organizationName: string) => ({ oauthAccount: { organizationUuid: org, accountUuid: account, organizationName } })

  // Account A's organization has three plugins in its library: ctm (newer than installed here),
  // new-tool (offered by the wemotion marketplace, not installed) and only-lib (from a
  // marketplace this machine does not know). Account B's library is empty.
  function libraries(seen: ReturnType<typeof world>['seen']) {
    const a = `${PLUGINS}/synced/${ORG_A}_${ACC_A}`
    seen.put(`${a}/manifest.json`, {
      lastUpdated: NOW - 2 * HOUR,
      plugins: [
        { pluginId: 'p1', name: 'ctm', version: '0003', marketplaceName: 'wemotion-gmbh/claude-plugins', installationPreference: 'auto_install' },
        { pluginId: 'p2', name: 'new-tool', version: '0001', marketplaceName: 'wemotion-gmbh/claude-plugins', installationPreference: 'auto_install' },
        { pluginId: 'p3', name: 'only-lib', version: '0001', marketplaceName: 'someone/else', installationPreference: 'auto_install' },
      ],
    })
    seen.put(`${a}/ctm.meta.json`, { server_plugin_id: 'p1' })
    seen.put(`${a}/ctm/.claude-plugin/plugin.json`, { name: 'ctm', version: '0.17.0' })
    seen.put(`${a}/new-tool~g2.meta.json`, { server_plugin_id: 'p2' })
    seen.put(`${a}/new-tool~g2/.claude-plugin/plugin.json`, { name: 'new-tool', version: '0.1.0' })
    seen.put(`${a}/only-lib.meta.json`, { server_plugin_id: 'p3' })
    seen.put(`${a}/only-lib/.claude-plugin/plugin.json`, { name: 'only-lib', version: '2.0.0' })
    seen.put(`${PLUGINS}/synced/${ORG_B}_${ACC_B}/manifest.json`, { lastUpdated: NOW - DAY, plugins: [] })
  }

  test('status names every synced library; a switch by the account switcher is told at its result, with what is missing and how to get it', async ($, on) => {
    const { seen } = world(on)
    libraries(seen)
    seen.put(CONFIG, login(ORG_A, ACC_A, 'wemotion'))
    on('tool.call', { tool: 'mcp__account-switcher__switch' }, () => {
      seen.put(CONFIG, login(ORG_B, ACC_B, 'Private'))
      return { result: 'Switched from a to b.' } as never
    })
    const status = String((await call($, 'status')).result)
    expect(status).toContain("Accounts and their organization's library on claude.ai (installed plugins belong to this machine, not to the account)")
    expect(status).toContain('• wemotion (active login · synced 2 h 0 min ago): 3 plugins · only in the library: new-tool, only-lib · newer in the library than installed: ctm 0.17.0 > 0.16.0')
    expect(status).toContain('\n\nAccounts and their')
    expect(status).toContain('• account of organization bbbbbbbb (other account · synced 24 h 0 min ago): no plugins in its library')
    expect(status).not.toContain('The login changed')

    const r = (await $.tool.call({ tool: 'mcp__account-switcher__switch', account: 'b' } as never)) as { result?: unknown; context?: readonly string[] }
    expect(String(r.result)).toBe('Switched from a to b.')
    const told = (r.context ?? []).join('\n')
    expect(told).toContain('[Plugin manager] The login changed: now Private (before: wemotion). The 4 enabled plugins installed here stay – plugins belong to this machine, not to the account.')
    expect(told).toContain("- Its organization's library on claude.ai has no plugins.")
    expect(told).toContain(
      "- No longer available – it came only from the previous account's library: new-tool (mcp__plugin-manager__install new-tool@wemotion), " +
        'only-lib (its marketplace someone/else is not added here: mcp__plugin-manager__add_marketplace, then mcp__plugin-manager__install).',
    )
    // Said once: the next look finds nothing new.
    expect(String((await call($, 'status')).result)).not.toContain('The login changed')
    // The other account keeps the name it had while it was active here.
    expect(String((await call($, 'status')).result)).toContain('• wemotion (other account · synced 2 h 0 min ago): 3 plugins')
  })

  test('a switch made elsewhere is told at the next prompt, once – also to a session that started before it', async ($, on) => {
    const { seen, clock } = world(on, { allCurrent: true, store: { login: `${ORG_B}_${ACC_B}`, logins: { [`${ORG_B}_${ACC_B}`]: { label: 'Private', at: NOW - DAY } } } })
    libraries(seen)
    seen.put(CONFIG, login(ORG_A, ACC_A, 'wemotion'))
    // Since the last session the login changed from B to A.
    const first = (await prompt($)).join('\n')
    expect(first).toContain('[Plugin manager] The login changed: now wemotion (before: Private).')
    expect(first).toContain("- Its organization's library on claude.ai: ctm 0.17.0, new-tool 0.1.0, only-lib 2.0.0; only there, not installed here: new-tool, only-lib (Claude Code loads those from the library).")
    expect(first).toContain("- Nothing the previous account's library brought is missing now.")
    await clock.advance(MINUTE)
    expect((await prompt($)).join('\n')).not.toContain('The login changed')
    // The /account pane switches back.
    seen.put(CONFIG, login(ORG_B, ACC_B, 'Private'))
    await clock.advance(MINUTE)
    expect((await prompt($)).join('\n')).toContain('[Plugin manager] The login changed: now Private (before: wemotion).')
  })

  test('the pane lists the accounts, the active login first', async ($, on) => {
    const { seen } = world(on, { pane: true, env: { LANG: 'de_DE.UTF-8' } })
    libraries(seen)
    seen.put(CONFIG, login(ORG_B, ACC_B, 'Privat'))
    await $.session.start({ cwd: '/' } as never)
    await command($, '')
    const ui = await $.ui.mount({ plugin: 'plugin-manager', component: 'Pane', requestId: 'plugin-manager', surface: 'terminal', props: { title: 'Plugins', isFocused: true, bodyColumns: 100, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} } } as never)
    expect(await ui.find({ type: 'Text', text: /^Konten – die Bibliothek ihrer Organisation auf claude\.ai$/ } as never)).toBeTruthy()
    const lines = ((await ui.findAll({ type: 'Text', text: /^[▶○] / } as never)) as { text?: string }[]).map(x => x.text)
    expect(lines[0]).toBe('▶ Privat (aktiver Login · synchronisiert vor 24 Std. 0 Min.): keine Plugins in seiner Bibliothek')
    expect(lines[1]).toMatch(/^○ Konto der Organisation aaaaaaaa \(anderes Konto · synchronisiert vor 2 Std\. 0 Min\.\): 3 Plugins · nur in der Bibliothek: new-tool, only-lib/)
    await ui.unmount()
  })
})

describe('Claude Code itself', () => {
  const SESSION = '0a1b2c3d-1111-2222-3333-444455556666'
  const TMUX = { TMUX: '/tmp/tmux-501/default,1,0', TMUX_PANE: '%3' }
  const restartKey = `restart:${SESSION}`

  test('the status says when the session runs an older Claude Code than is installed', async ($, on) => {
    const { seen } = world(on)
    expect(String((await call($, 'status')).result)).toContain('Claude Code: 2.1.346, as installed.')
    seen.engine.installed = '2.1.347'
    expect(String((await call($, 'status')).result)).toContain(
      'Claude Code: this session runs 2.1.346, installed is 2.1.347 → mcp__plugin-manager__restart restarts this session onto it',
    )
    expect((await command($, 'status')).text).toContain('Claude Code: this session runs 2.1.346, installed is 2.1.347 – /plugin-manager restart')
  })

  test('a hint on the prompt names it, with the tool', async ($, on) => {
    const { seen } = world(on, { allCurrent: true })
    seen.engine.installed = '2.1.347'
    const context = (await prompt($)).join('\n')
    expect(context).toContain('- Claude Code itself: this session runs 2.1.346, installed is 2.1.347. mcp__plugin-manager__restart restarts this session')
  })

  test('in a tmux pane: the restart runs after the turn, from a helper that ends the process and resumes the session there', async ($, on) => {
    const { seen, clock } = world(on, { session: SESSION, env: TMUX })
    seen.engine.installed = '2.1.347'
    seen.engine.panePid = PID
    const r = await call($, 'restart', { resumePrompt: 'Go on with step 4; start the dev server again.' })
    expect(String(r.result)).toContain('Scheduled: once this turn has ended, this session restarts onto Claude Code 2.1.347 (it runs 2.1.346;')
    expect(String(r.result)).toContain('in the same tmux pane %3')
    // Something newer is installed already: no `claude update`, and nothing runs mid-turn.
    expect(seen.engine.runs).toEqual([])
    expect(seen.stored[restartKey]).toMatchObject({ session: SESSION, pid: PID, from: '2.1.346', to: '2.1.347', stage: 'scheduled' })

    await $.turn.complete(turn)
    await clock.advance(2_000)
    expect(seen.engine.runs).toEqual(['helper'])
    expect(seen.engine.script).toContain(`PID='${PID}'`)
    expect(seen.engine.script).toContain("SOCK='/tmp/tmux-501/default'")
    expect(seen.engine.script).toContain('tm set-option -p -t "$PANE" remain-on-exit on')
    expect(seen.engine.script).toContain('kill -TERM "$PID"')
    expect(seen.engine.script).toContain(`CMD='exec '\\''/usr/local/bin/claude'\\'' --resume '\\''${SESSION}'\\'''`)
    expect(seen.engine.script).toContain('tm respawn-pane -t "$PANE" -c "$CWD" "$CMD"')
    expect(seen.stored[restartKey]).toMatchObject({ stage: 'running' })
    // The old process sends nothing: the new one does.
    expect(seen.prompts).toEqual([])
  })

  test('the new process finds the restart and sends the resume prompt, once', async ($, on) => {
    const job = { session: SESSION, pid: '1111', resumePrompt: 'Go on with step 4.', at: NOW - 5_000, from: '2.1.346', to: '2.1.347', stage: 'running', log: '/tmp/x.log' }
    const { seen, clock } = world(on, { session: SESSION, store: { [restartKey]: job } })
    seen.engine.running = '2.1.347'
    seen.engine.installed = '2.1.347'
    await $.session.start({ cwd: '/', source: 'resume' } as never)
    expect(seen.prompts).toEqual([])
    await clock.advance(4_000)
    expect(seen.prompts).toHaveLength(1)
    expect(seen.prompts[0]).toContain('[Plugin manager] This session was restarted as you scheduled: Claude Code 2.1.346 → 2.1.347.')
    expect(seen.prompts[0]).toContain('--- Your resume prompt ---\nGo on with step 4.')
    expect(seen.stored[restartKey]).toBeUndefined()
    await $.session.start({ cwd: '/', source: 'resume' } as never)
    await clock.advance(4_000)
    expect(seen.prompts).toHaveLength(1)
  })

  test('a restart that left the session on the old version is said so, and not hinted again', async ($, on) => {
    const job = { session: SESSION, pid: '1111', resumePrompt: 'Go on.', at: NOW - 5_000, from: '2.1.346', to: '2.1.347', stage: 'running', log: '/tmp/x.log' }
    const { seen, clock } = world(on, { session: SESSION, allCurrent: true, store: { [restartKey]: job } })
    seen.engine.installed = '2.1.347'
    await $.session.start({ cwd: '/', source: 'resume' } as never)
    await clock.advance(4_000)
    expect(seen.prompts[0]).toContain('but it runs Claude Code 2.1.346 as before although 2.1.347 is installed')
    expect((await prompt($)).join('\n')).not.toContain('Claude Code itself')
    expect(String((await call($, 'status')).result)).toContain('a restart did not change that')
  })

  test('nothing newer installed: claude update runs first; still nothing newer, nothing is scheduled', async ($, on) => {
    const { seen, clock } = world(on, { session: SESSION, env: TMUX })
    seen.engine.panePid = PID
    const r = await call($, 'restart')
    expect(seen.engine.runs).toEqual(['claude update'])
    expect(String(r.result)).toContain('claude update: Claude Code is up to date (2.1.346)')
    expect(String(r.result)).toContain('nothing newer to restart onto, so nothing was scheduled')
    await $.turn.complete(turn)
    await clock.advance(2_000)
    expect(seen.engine.runs).toEqual(['claude update'])
    expect(seen.stored[restartKey]).toBeUndefined()
  })

  test('claude update installs something newer: the restart is scheduled; update=false does not run it', async ($, on) => {
    const { seen } = world(on, { session: SESSION, env: TMUX })
    seen.engine.panePid = PID
    seen.engine.afterUpdate = '2.1.348'
    expect(String((await call($, 'restart', { update: false })).result)).toContain('nothing newer to restart onto')
    expect(seen.engine.runs).toEqual([])
    const r = await call($, 'restart')
    expect(seen.engine.runs).toEqual(['claude update'])
    expect(String(r.result)).toContain('this session restarts onto Claude Code 2.1.348 (it runs 2.1.346;')
  })

  test('a background session restarts through claude respawn', async ($, on) => {
    const { seen, clock } = world(on, { session: SESSION })
    seen.engine.installed = '2.1.347'
    seen.engine.agents = [{ pid: 7, kind: 'background', id: 'aaaa1111', sessionId: 'another' }, { pid: 5151, kind: 'background', id: '590c82aa', sessionId: SESSION }]
    expect(String((await call($, 'restart')).result)).toContain('claude respawn 590c82aa')
    await $.turn.complete(turn)
    await clock.advance(2_000)
    expect(seen.engine.script).toContain(`"$EXE" respawn '590c82aa'`)
    // `claude respawn` ends the session's process group: the helper runs in a session of its own.
    expect(seen.engine.launch).toContain('setsid sh -c "$1"')
    expect(seen.engine.launch).toContain('POSIX::setsid()')
    expect(seen.engine.script).not.toContain('kill -TERM')
  })

  test('claude started from a shell in the pane: the command is typed into that shell', async ($, on) => {
    const { seen, clock } = world(on, { session: SESSION, env: TMUX })
    seen.engine.installed = '2.1.347'
    seen.engine.panePid = '900'
    seen.engine.ppid = '900'
    seen.engine.agents = [{ pid: 5151, kind: 'interactive', sessionId: SESSION }]
    expect(String((await call($, 'restart')).result)).toContain('typed into the shell of the tmux pane %3')
    await $.turn.complete(turn)
    await clock.advance(2_000)
    expect(seen.engine.script).toContain('tm send-keys -t "$PANE" -l "$CMD"')
    expect(seen.engine.script).toContain("PID='5151'")
    expect(seen.engine.script).not.toContain('respawn-pane')
  })

  test('a session started from another session\'s shell inherits that one\'s CLAUDE_PID: the listing names the right process, or nothing is ended', async ($, on) => {
    // CLAUDE_PID in the environment (4242) is the other session's; this one runs as 5151.
    const { seen, clock } = world(on, { session: SESSION, env: TMUX })
    seen.engine.installed = '2.1.347'
    seen.engine.panePid = '5151'
    // Not listed: the pane runs another process than the environment names, so nothing is scheduled.
    expect(String((await call($, 'restart')).result)).toContain('This session cannot restart itself: its tmux pane %3 runs process 5151, which is neither this session (process 4242)')
    seen.engine.agents = [{ pid: Number(PID), kind: 'interactive', sessionId: 'the-other-session' }, { pid: 5151, kind: 'interactive', sessionId: SESSION }]
    expect(String((await call($, 'restart')).result)).toContain('Scheduled: once this turn has ended')
    await $.turn.complete(turn)
    await clock.advance(2_000)
    expect(seen.engine.script).toContain("PID='5151'")
    expect(seen.engine.script).not.toContain(`PID='${PID}'`)
  })

  test('in a terminal without tmux: the process ends and the session carries on in the background, with a line in the terminal', async ($, on) => {
    const { seen, clock } = world(on, { session: SESSION })
    seen.engine.installed = '2.1.347'
    seen.engine.tty = 'ttys004'
    seen.engine.agents = [{ pid: 5151, kind: 'interactive', sessionId: SESSION }]
    const r = String((await call($, 'restart')).result)
    expect(r).toContain('carries on as a background session (claude --bg --resume)')
    expect(r).toContain('`claude attach <id>`')
    expect(seen.stored[restartKey]).toMatchObject({ takeover: true, pid: '5151' })
    await $.turn.complete(turn)
    await clock.advance(2_000)
    const script = seen.engine.script
    expect(script).toContain("PID='5151'")
    expect(script).toContain("TTY='/dev/ttys004'")
    expect(script).toContain('kill -TERM "$PID"')
    expect(script).toContain(`OUT=$('/usr/local/bin/claude' --bg --resume '${SESSION}' 2>&1)`)
    expect(script).toContain("Open it here again with: claude attach '\"$ID\"''")
    expect(script).not.toContain('SOCK=')
    // The helper waits for the old process before it resumes: a session still running would be copied.
    expect(script.indexOf('while kill -0 "$PID"')).toBeLessThan(script.indexOf('OUT=$('))
  })

  test('the new background process says where the session went', async ($, on) => {
    const job = { session: SESSION, pid: '1111', resumePrompt: 'Go on.', at: NOW - 5_000, from: '2.1.346', to: '2.1.347', stage: 'running', log: '/tmp/x.log', takeover: true }
    const { seen, clock } = world(on, { session: SESSION, store: { [restartKey]: job } })
    seen.engine.running = '2.1.347'
    seen.engine.installed = '2.1.347'
    seen.engine.agents = [{ pid: 6262, kind: 'background', id: '0a1b2c3d', sessionId: SESSION }]
    await $.session.start({ cwd: '/', source: 'resume' } as never)
    await clock.advance(4_000)
    expect(seen.prompts).toHaveLength(1)
    expect(seen.prompts[0]).toContain('it now runs as a background session (id 0a1b2c3d)')
    expect(seen.prompts[0]).toContain('`claude attach 0a1b2c3d` opens it again')
  })

  test('the user keeps the model from moving a terminal\'s session to the background; their own command still does', { options: { restartIntoBackground: false } }, async ($, on) => {
    const { seen, clock } = world(on, { session: SESSION })
    seen.engine.installed = '2.1.347'
    seen.engine.tty = 'ttys004'
    seen.engine.agents = [{ pid: 5151, kind: 'interactive', sessionId: SESSION }]
    const r = String((await call($, 'restart')).result)
    expect(r).toContain('This session cannot restart itself')
    expect(r).toContain('option restartIntoBackground')
    expect(seen.stored[restartKey]).toBeUndefined()
    const mine = await command($, 'restart')
    expect(mine.text).toContain('This session restarts onto Claude Code 2.1.347')
    expect(mine.text).toContain('claude attach <id>')
    await clock.advance(2_000)
    expect(seen.engine.script).toContain('--bg --resume')
  })

  test('a session without a terminal (an app or an editor hosts it): nothing is scheduled, the command for the user is named', async ($, on) => {
    const { seen, clock } = world(on, { session: SESSION })
    seen.engine.installed = '2.1.347'
    seen.engine.agents = [{ pid: 5151, kind: 'interactive', sessionId: SESSION }]
    const r = await call($, 'restart')
    expect(String(r.result)).toContain('This session cannot restart itself: it is neither a background session nor hosted in a tmux pane, and it does not run in a terminal')
    expect(String(r.result)).toContain(`\`claude --resume ${SESSION}\``)
    await $.turn.complete(turn)
    await clock.advance(2_000)
    expect(seen.engine.runs).toEqual([])
  })

  test('a session the listing does not name: its process is not known for sure, so nothing is ended', async ($, on) => {
    const { seen, clock } = world(on, { session: SESSION })
    seen.engine.installed = '2.1.347'
    seen.engine.tty = 'ttys004'
    const r = await call($, 'restart')
    expect(String(r.result)).toContain('This session cannot restart itself: it is neither a background session nor hosted in a tmux pane, and `claude agents` does not list this session')
    expect(String(r.result)).toContain(`\`claude --resume ${SESSION}\``)
    await $.turn.complete(turn)
    await clock.advance(2_000)
    expect(seen.engine.runs).toEqual([])
  })

  test('the process is still there after the watch: the model is told, with its resume prompt', async ($, on) => {
    const { seen, clock } = world(on, { session: SESSION, env: TMUX })
    seen.engine.installed = '2.1.347'
    seen.engine.panePid = PID
    await call($, 'restart', { resumePrompt: 'Go on with step 4.' })
    await $.turn.complete(turn)
    await clock.advance(2_000)
    expect(seen.prompts).toEqual([])
    await clock.advance(95_000)
    expect(seen.prompts).toHaveLength(1)
    expect(seen.prompts[0]).toContain('[Plugin manager] The restart you scheduled did not happen: this process was not ended.')
    expect(seen.prompts[0]).toContain('--- Your resume prompt ---\nGo on with step 4.')
    expect(seen.stored[restartKey]).toBeUndefined()
  })

  test('an interrupted turn drops it; subagents and the option refuse; a reload beside it is moot', async ($, on) => {
    const { seen, clock } = world(on, { session: SESSION, env: TMUX })
    seen.engine.installed = '2.1.347'
    seen.engine.panePid = PID
    expect((await call($, 'restart', { agentId: 'sub-1' })).deny).toMatch(/main agent/)
    await call($, 'restart')
    expect(String((await call($, 'reload')).result)).toContain('Nothing added: a restart of this session is scheduled')
    await $.turn.complete({ ...(turn as object), isAborted: true } as never)
    await clock.advance(2_000)
    expect(seen.engine.runs).toEqual([])
    expect(seen.stored[restartKey]).toBeUndefined()
    expect(seen.toasts.join('\n')).toContain('scheduled restart dropped')
  })

  test('the user turned restarts by the model off', { options: { allowModelRestart: false } }, async ($, on) => {
    world(on, { session: SESSION, env: TMUX })
    expect((await call($, 'restart')).deny).toMatch(/option allowModelRestart/)
  })

  test('/plugin-manager restart: the person\'s own, at once and without a prompt afterwards', async ($, on) => {
    const { seen, clock } = world(on, { session: SESSION, env: TMUX })
    seen.engine.panePid = PID
    const r = await command($, 'restart')
    expect(r.text).toContain('This session restarts onto Claude Code 2.1.346 (it runs 2.1.346) in a moment.')
    await clock.advance(2_000)
    expect(seen.engine.runs).toEqual(['claude update', 'helper'])
    expect(seen.stored[restartKey]).toMatchObject({ resumePrompt: '', stage: 'running' })
  })
})

