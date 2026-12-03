import { useLoad } from '@/hooks/useLoad'
import { session } from '@/services/session'
import { claimsOf } from './claims'
import { type Remote, type RemoteLink, type RemoteManifest, remotes, SHELL_CONTRACT } from './registry'

export interface RemoteProduct {
  remote: Remote
  manifest: RemoteManifest
  /** The account may see the product's admin screens (group and second factor). */
  admin: boolean
}

let loading: Promise<{ remote: Remote; manifest: RemoteManifest }[]> | null = null

/** Every remote's manifest, once per page; a remote that does not load is left out (its route
 * still says it is unavailable). */
function manifests() {
  loading ??= Promise.all(
    remotes().map((remote) =>
      remote.loadManifest().then(
        (manifest) => ({ remote, manifest }),
        () => null,
      ),
    ),
  ).then((list) => list.filter((item): item is { remote: Remote; manifest: RemoteManifest } => item !== null))
  return loading
}

/** For tests: forget the loaded manifests. */
export function resetRemoteManifests() {
  loading = null
}

/** The remote products this account sees, by the groups in its token. */
export function useRemoteProducts(): RemoteProduct[] {
  const { result } = useLoad(manifests)
  const claims = claimsOf(session.token)
  if (result.state !== 'ready' || !claims) return []
  return result.data
    .filter(({ manifest }) => manifest.contract === SHELL_CONTRACT && manifest.visibleWhen(claims.groups))
    .map(({ remote, manifest }) => ({ remote, manifest, admin: manifest.adminWhen(claims.groups, claims.mfa) }))
}

export function hrefOf(product: RemoteProduct, link: RemoteLink): string {
  return `${product.manifest.basePath}/${link.path}`
}

/** Whether `pathname` is one of a product's full-bleed pages (RemoteManifest.fullBleed). */
export function isFullBleed(products: RemoteProduct[], pathname: string): boolean {
  return products.some(({ manifest }) =>
    (manifest.fullBleed ?? []).some((path) => {
      const page = `${manifest.basePath}/${path}`
      return pathname === page || pathname.startsWith(`${page}/`)
    }),
  )
}
