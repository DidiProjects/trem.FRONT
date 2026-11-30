import { Alert, Box } from '@mui/material'
import { Component, Suspense, useMemo, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { useSnackbar } from 'notistack'
import { FullPageSpinner } from '@/components/FullPageStatus'
import { refresh, session } from '@/services/session'
import { claimsOf } from './claims'
import type { Remote, ShellContext } from './registry'

/** A remote that fails to load or to render stays inside this box: the rest of trem goes on. */
class RemoteBoundary extends Component<{ label: string; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (this.state.failed) {
      return (
        <Box sx={{ p: 3 }}>
          <Alert severity="warning">{this.props.label} está indisponível agora. Tente de novo em instantes.</Alert>
        </Box>
      )
    }
    return this.props.children
  }
}

/** Seconds before expiry at which the shell renews instead of handing out the token. */
const EARLY = 30

function fresh(token: string | null): boolean {
  if (!token) return false
  try {
    const exp = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).exp as number
    return exp - Date.now() / 1000 > EARLY
  } catch {
    return false
  }
}

/** The remote's App at its base path, with the shell's context (docs/SHELL.md, section 1). The
 * token is never a fixed value: getAccessToken gives the current one or renews it through the one
 * refresh() of session.ts, so renewals never run in parallel. */
export function RemoteRoute({ remote }: { remote: Remote }) {
  const navigate = useNavigate()
  const { enqueueSnackbar } = useSnackbar()
  const claims = claimsOf(session.token)
  const who = claims ? `${claims.username}|${claims.groups.join(',')}|${claims.mfa}` : ''

  const shell = useMemo<ShellContext>(
    () => ({
      contract: 1,
      getAccessToken: async () => (fresh(session.token) ? session.token : refresh()),
      user: {
        username: claims?.username ?? '',
        displayName: claims?.displayName ?? '',
        email: claims?.email,
        groups: claims?.groups ?? [],
        mfa: claims?.mfa ?? false,
      },
      basePath: remote.basePath,
      navigate: (to: string) => navigate(to),
      notify: (message, variant) => enqueueSnackbar(message, { variant }),
      apiBaseUrl: remote.apiBaseUrl,
    }),
    // `who` stands for the claims: a new object each render, the same person and groups.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [remote, navigate, enqueueSnackbar, who],
  )

  return (
    <RemoteBoundary label={remote.label}>
      <Suspense fallback={<FullPageSpinner />}>
        <remote.App shell={shell} />
      </Suspense>
    </RemoteBoundary>
  )
}

