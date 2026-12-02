/** What the shell reads from the access token to show remote products (serverScripts.FRONT
 * docs/SHELL.md): the person, all their authentik groups and whether the login had a second
 * factor. Only for the menu: each API verifies the token itself. trem.API's /me permissions are
 * not enough here, since it keeps only the groups that name its own permissions. */

export interface TokenClaims {
  username: string
  displayName: string
  email?: string
  groups: string[]
  mfa: boolean
}

export function claimsOf(token: string | null): TokenClaims | null {
  if (!token) return null
  const part = token.split('.')[1]
  if (!part) return null
  try {
    const json = atob(part.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(part.length / 4) * 4, '='))
    const claims = JSON.parse(decodeURIComponent(escape(json))) as Record<string, unknown>
    const groups = Array.isArray(claims.groups) ? claims.groups.filter((g): g is string => typeof g === 'string') : []
    const amr = Array.isArray(claims.amr) ? claims.amr : []
    const username = typeof claims.preferred_username === 'string' ? claims.preferred_username : ''
    return {
      username,
      displayName: typeof claims.name === 'string' && claims.name ? claims.name : username,
      email: typeof claims.email === 'string' ? claims.email : undefined,
      groups,
      mfa: amr.includes('mfa') || amr.includes('otp'),
    }
  } catch {
    return null
  }
}
