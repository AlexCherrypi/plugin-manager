// A reload the model scheduled for the end of its turn. Kept in $.state, so a fresh copy
// of the module – /reload-plugins replaces this plugin too when it was updated itself –
// still sends the resume prompt. `session`: the session it belongs to; `at`: when it was
// scheduled (ms), its identity; `stage`: scheduled until the turn has ended, then running.
export type KeptReload = {
  session: string
  resumePrompt: string
  at: number
  stage: 'scheduled' | 'running'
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

declare module 'claude-code' {
  interface PluginState {
    'plugin-manager': {
      reload: KeptReload | null
      loaded: KeptLoaded | null
    }
  }
}
