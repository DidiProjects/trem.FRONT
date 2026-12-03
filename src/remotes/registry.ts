import { loadRemote, registerRemotes } from '@module-federation/runtime'
import { type ComponentType, lazy, type LazyExoticComponent } from 'react'
import { env } from '@/config/env'

/** Module Federation remotes the shell knows (serverScripts.FRONT docs/SHELL.md, section 3). Each
 * comes from a build variable; a remote without one is simply not there. The shell reads its
 * manifest before its App, so the menu shows while the App downloads. */

export const SHELL_CONTRACT = 1

export interface RemoteLink {
  label: string
  path: string
  icon?: string
  keywords?: string
}

export interface RemoteManifest {
  contract: number
  id: string
  label: string
  basePath: string
  visibleWhen: (groups: readonly string[]) => boolean
  menu: RemoteLink[]
  adminMenu: RemoteLink[]
  adminWhen: (groups: readonly string[], mfa: boolean) => boolean
  commands: RemoteLink[]
  /** Pages (paths under basePath, and below them) that take the whole content area, without the
   * max width and padding of a reading page: a file explorer, a board. Optional in contract 1. */
  fullBleed?: string[]
}

export interface ShellContext {
  contract: 1
  getAccessToken(): Promise<string | null>
  user: { username: string; displayName: string; email?: string; groups: readonly string[]; mfa: boolean }
  basePath: string
  navigate(to: string): void
  notify(message: string, variant?: 'success' | 'info' | 'warning' | 'error'): void
  apiBaseUrl: string
}

export interface Remote {
  id: string
  /** Its name and where the shell mounts it, known before the manifest loads (the route and the
   * "unavailable" message need them). */
  label: string
  basePath: string
  apiBaseUrl: string
  loadManifest(): Promise<RemoteManifest>
  /** Its App, loaded on first render (one per remote for the whole page). */
  App: LazyExoticComponent<ComponentType<{ shell: ShellContext }>>
}

function remote(id: string, label: string, basePath: string, apiBaseUrl: string): Remote {
  return {
    id,
    label,
    basePath,
    apiBaseUrl,
    loadManifest: async () => {
      const loaded = await loadRemote<{ default: RemoteManifest }>(`${id}/manifest`)
      if (!loaded) throw new Error(`${id}: no manifest`)
      return loaded.default
    },
    App: lazy(async () => {
      const loaded = await loadRemote<{ default: ComponentType<{ shell: ShellContext }> }>(`${id}/App`)
      if (!loaded) throw new Error(`${id}: no App`)
      return loaded
    }),
  }
}

function configured(): Remote[] {
  const list: Remote[] = []
  if (env.remoteScripts && env.scriptsApiUrl) {
    registerRemotes([{ name: 'scripts', entry: env.remoteScripts, type: 'module' }])
    list.push(remote('scripts', 'Scripts', '/scripts', env.scriptsApiUrl))
  }
  return list
}

let known: Remote[] | null = null

/** The remotes of this build (tests replace them with setRemotes). */
export function remotes(): Remote[] {
  known ??= configured()
  return known
}

export function setRemotes(list: Remote[]) {
  known = list
}
