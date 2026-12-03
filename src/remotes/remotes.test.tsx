import { lazy, StrictMode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '@/App'
import { session } from '@/services/session'
import { ME, RENEW, fakeApi, fakeToken, json, storedSession } from '@/test/fakeApi'
import { claimsOf } from './claims'
import { type Remote, type RemoteManifest, setRemotes, type ShellContext } from './registry'
import { resetRemoteManifests } from './useRemoteProducts'

const MANIFEST: RemoteManifest = {
  contract: 1,
  id: 'scripts',
  label: 'Scripts',
  basePath: '/scripts',
  visibleWhen: (groups) => groups.some((g) => g.startsWith('exec-proj-')) || groups.includes('serverscripts:admin'),
  menu: [
    { label: 'Arquivos', path: 'arquivos', icon: 'folder' },
    { label: 'Sessões de IDE', path: 'sessoes', icon: 'code' },
  ],
  adminMenu: [{ label: 'Servidor', path: 'admin/servidor' }],
  adminWhen: (groups, mfa) => groups.includes('serverscripts:admin') && mfa,
  commands: [{ label: 'Nova sessão de IDE', path: 'sessoes/nova', keywords: 'rstudio' }],
}

// What the fake portal was mounted with, for the assertions.
const mounts = vi.fn<(shell: ShellContext) => void>()

function FakeScripts({ shell }: { shell: ShellContext }) {
  mounts(shell)
  return <p>portal do Scripts para {shell.user.username}</p>
}

function remote(changes: Partial<Remote> = {}): Remote {
  return {
    id: 'scripts',
    label: 'Scripts',
    basePath: '/scripts',
    apiBaseUrl: 'https://scripts.example/api',
    loadManifest: async () => MANIFEST,
    App: lazy(async () => ({ default: FakeScripts })),
    ...changes,
  }
}

/** The tab's session, renewed into a token carrying these groups and second factor. */
function login(groups: string[], amr = ['pwd']) {
  fakeApi({
    [RENEW]: () => json({ access_token: fakeToken('ana', 15, { groups, amr, name: 'Ana' }), refresh_token: 'r2' }),
    'GET /me': () => json(ME),
  })
}

function openAt(path: string) {
  storedSession()
  window.history.replaceState(null, '', path)
  return render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}

afterEach(() => {
  session.forget()
  setRemotes([])
  resetRemoteManifests()
  mounts.mockClear()
})

describe('remote products', () => {
  it('a project member sees Scripts in the menu and Ctrl K, and the route mounts its App', async () => {
    setRemotes([remote()])
    login(['exec-proj-painel'])
    openAt('/scripts/arquivos')
    expect(await screen.findByText('portal do Scripts para ana')).toBeInTheDocument()
    const nav = screen.getByRole('navigation', { name: 'Navegação principal' })
    const pages = await within(nav).findByRole('list', { name: 'Páginas de Scripts' })
    expect(within(pages).getByRole('link', { name: 'Arquivos' })).toHaveAttribute('href', '/scripts/arquivos')
    expect(within(pages).queryByRole('link', { name: 'Servidor' })).toBeNull()

    const shell = mounts.mock.lastCall?.[0]
    expect(shell?.contract).toBe(1)
    expect(shell?.basePath).toBe('/scripts')
    expect(shell?.apiBaseUrl).toBe('https://scripts.example/api')
    expect(shell?.user).toMatchObject({ username: 'ana', displayName: 'Ana', groups: ['exec-proj-painel'], mfa: false })
    expect(await shell?.getAccessToken()).toBe(session.token)

    await userEvent.keyboard('{Control>}k{/Control}')
    await userEvent.type(await screen.findByRole('combobox'), 'rstudio')
    expect(await screen.findByRole('option', { name: /Nova sessão de IDE/ })).toBeInTheDocument()
  })

  it('the admin with a second factor also gets the admin pages', async () => {
    setRemotes([remote()])
    login(['serverscripts:admin'], ['pwd', 'mfa'])
    openAt('/scripts/admin/servidor')
    const nav = await screen.findByRole('navigation', { name: 'Navegação principal' })
    expect(await within(nav).findByRole('link', { name: 'Servidor' })).toHaveAttribute('href', '/scripts/admin/servidor')
  })

  it('someone in none of its groups does not see it', async () => {
    setRemotes([remote()])
    login(['trem:ai'])
    openAt('/')
    const nav = await screen.findByRole('navigation', { name: 'Navegação principal' })
    // The trem's own products are in the menu: the remote one never joins them.
    await within(nav).findByRole('link', { name: 'IA' })
    expect(within(nav).queryByText('Scripts')).toBeNull()
  })

  it('a remote that does not load says so, and the rest of trem goes on', async () => {
    setRemotes([
      remote({
        loadManifest: async () => MANIFEST,
        App: lazy(async () => {
          throw new Error('remoteEntry.js 404')
        }),
      }),
    ])
    login(['exec-proj-painel'])
    openAt('/scripts/arquivos')
    expect(await screen.findByText('Scripts está indisponível agora. Tente de novo em instantes.')).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Navegação principal' })).toBeInTheDocument()
  })

  it('a manifest of another contract is left out', async () => {
    setRemotes([remote({ loadManifest: async () => ({ ...MANIFEST, contract: 2 }) })])
    login(['exec-proj-painel'])
    openAt('/')
    const nav = await screen.findByRole('navigation', { name: 'Navegação principal' })
    // The trem's own products are in the menu: the remote one never joins them.
    await within(nav).findByRole('link', { name: 'IA' })
    expect(within(nav).queryByText('Scripts')).toBeNull()
  })
})

describe('token claims', () => {
  it('reads groups, name and the second factor; nothing from a broken token', () => {
    expect(claimsOf(fakeToken('bia', 15, { groups: ['a'], amr: ['pwd', 'mfa'], name: 'Bia' }))).toEqual({
      username: 'bia',
      displayName: 'Bia',
      email: undefined,
      groups: ['a'],
      mfa: true,
    })
    expect(claimsOf('not-a-token')).toBeNull()
    expect(claimsOf(null)).toBeNull()
  })
})

test('full-bleed pages: the ones a manifest names, and the pages below them', async () => {
  const { isFullBleed } = await import('./useRemoteProducts')
  const product = { manifest: { basePath: '/scripts', fullBleed: ['arquivos'] } } as unknown as Parameters<typeof isFullBleed>[0][number]
  expect(isFullBleed([product], '/scripts/arquivos')).toBe(true)
  expect(isFullBleed([product], '/scripts/arquivos/x')).toBe(true)
  expect(isFullBleed([product], '/scripts/arquivos-velhos')).toBe(false)
  expect(isFullBleed([product], '/scripts/sessoes')).toBe(false)
  expect(isFullBleed([{ manifest: { basePath: '/scripts' } } as never], '/scripts/arquivos')).toBe(false)
})
