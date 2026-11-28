// A reload the model scheduled for the end of its turn. Kept in $.state, so a fresh copy
// of the module – /reload-plugins replaces this plugin too when it was updated itself –
// still sends the resume prompt. `session`: the session it belongs to; `at`: when it was
// scheduled (ms), its identity; `stage`: scheduled until the turn has ended, then running.
export type KeptReload = {
  session: string
  resumePrompt: string
  at: number
  stage: 'scheduled' | 'running'
  // What to reload; absent (kept by 0.2.0): the plugins.
  what?: 'plugins' | 'skills' | 'both'
}

// What was installed when this process last loaded its plugins: plugin id -> the folder
// name of the installed version. Only read where the engine's own in-use markers cannot be
// (see loadedDir in hooks/register.ts). `owner`: the process (its pid), else the session.
export type KeptLoaded = {
  owner: string
  at: number
  // A /reload-plugins is running: the next copy of the module takes a new reading.
  reloading: boolean
  plugins: Record<string, string>
}

// One plugin on a marketplace's page of the pane. tone: ok current · behind its marketplace ·
// reload: installed but not loaded so · off: disabled or gone · missing: not installed.
export type PanePlugin = { id: string; name: string; text: string; tone: 'ok' | 'behind' | 'reload' | 'off' | 'missing' }

// One marketplace as the pane draws it.
export type PaneMarket = {
  name: string
  source: string
  // "updated 3 h ago"
  updated: string
  stale: boolean
  allowed: boolean
  // A model added it; the person has not decided yet.
  awaiting: boolean
  note: string
  noteByModel: boolean
  // Plugins it offers, and how many of them are installed from it.
  total: number
  installed: number
  behind: number
  reload: number
  missing: string[]
  plugins: PanePlugin[]
}

// What the pane says is going on, and how its last action ended.
export type PaneActivity = {
  // The step that runs now ("Updating ctm@wemotion (3/15)"); '' none.
  now: string
  // The marketplace and the plugin (name@marketplace) it works on; '' none.
  market: string
  plugin: string
  // Counts up while a step runs: the mark that moves.
  frame: number
  // How the last action from the pane ended; '' none yet.
  last: string
  lastFailed: boolean
}

// One account whose organization's library on claude.ai is synced on this machine, as a line.
export type PaneLibrary = { active: boolean; text: string }

declare module 'claude-code' {
  interface PluginState {
    'plugin-manager': {
      pane: Shaped<PaneMarket[]>
      // The marketplace whose page the pane shows; '' the list.
      view: Shaped<string>
      activity: Shaped<PaneActivity>
      libraries: Shaped<PaneLibrary[]>
      reload: KeptReload | null
      loaded: KeptLoaded | null
    }
  }
}
