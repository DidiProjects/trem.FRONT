import { Box, List, ListItemButton, ListItemIcon, ListItemText } from '@mui/material'
import type { SvgIconComponent } from '@mui/icons-material'
import CodeOutlined from '@mui/icons-material/CodeOutlined'
import FolderOutlined from '@mui/icons-material/FolderOutlined'
import AdminPanelSettingsOutlined from '@mui/icons-material/AdminPanelSettingsOutlined'
import WidgetsOutlined from '@mui/icons-material/WidgetsOutlined'
import { NavLink, useLocation } from 'react-router'
import { hrefOf, useRemoteProducts } from './useRemoteProducts'

// The manifest names its icons, so it loads light and before the App (docs/SHELL.md).
const ICONS: Record<string, SvgIconComponent> = { folder: FolderOutlined, code: CodeOutlined }

const itemSx = {
  borderRadius: '12px',
  minHeight: 36,
  color: 'text.secondary',
  '&.active': { bgcolor: 'action.selected', color: 'text.primary', fontWeight: 800 },
} as const

/** The remote products in the side menu: each product, and its pages while it is open. */
export function RemoteNav({ onNavigate }: { onNavigate?: () => void }) {
  const products = useRemoteProducts()
  const { pathname } = useLocation()
  return (
    <>
      {products.map((product) => {
        const { manifest } = product
        const open = pathname === manifest.basePath || pathname.startsWith(`${manifest.basePath}/`)
        const links = [...manifest.menu, ...(product.admin ? manifest.adminMenu : [])]
        return (
          <Box component="li" key={manifest.id} sx={{ listStyle: 'none', borderRadius: '16px', bgcolor: open ? 'action.hover' : 'transparent' }}>
            <ListItemButton
              component={NavLink}
              to={hrefOf(product, manifest.menu[0] ?? { label: manifest.label, path: '' })}
              onClick={onNavigate}
              sx={{ ...itemSx, minHeight: 44, color: open ? 'text.primary' : 'text.secondary' }}
            >
              <ListItemIcon sx={{ minWidth: 40 }}>
                <WidgetsOutlined fontSize="small" />
              </ListItemIcon>
              <ListItemText primary={manifest.label} slotProps={{ primary: { sx: { fontWeight: 700 } } }} />
            </ListItemButton>
            {open && (
              <List dense disablePadding aria-label={`Páginas de ${manifest.label}`} sx={{ pl: 5.5, pt: 0.5, pb: 0.75, display: 'grid', gap: 0.5 }}>
                {links.map((link) => {
                  const Icon = link.icon ? ICONS[link.icon] : manifest.adminMenu.includes(link) ? AdminPanelSettingsOutlined : undefined
                  return (
                    <ListItemButton key={link.path} component={NavLink} to={hrefOf(product, link)} onClick={onNavigate} sx={itemSx}>
                      {Icon && (
                        <ListItemIcon sx={{ minWidth: 28, color: 'inherit' }}>
                          <Icon sx={{ fontSize: 16 }} />
                        </ListItemIcon>
                      )}
                      <ListItemText primary={link.label} slotProps={{ primary: { sx: { fontWeight: 'inherit', fontSize: 14 } } }} />
                    </ListItemButton>
                  )
                })}
              </List>
            )}
          </Box>
        )
      })}
    </>
  )
}
