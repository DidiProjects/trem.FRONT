import { useState, type FormEvent, type ReactNode } from 'react'
import { Alert, Box, Button, Stack, TextField, Typography } from '@mui/material'
import ContentCopy from '@mui/icons-material/ContentCopy'
import { QRCodeSVG } from 'qrcode.react'
import { AuthLayout } from '@/components/AuthLayout'

/** The key inside authentik's otpauth:// address, in groups of four to type by hand. */
function totpSecret(configUrl: string): string {
  try {
    const secret = new URL(configUrl).searchParams.get('secret') ?? ''
    return secret.replace(/(.{4})(?=.)/g, '$1 ')
  } catch {
    return ''
  }
}

interface Props {
  configUrl: string
  /** What asked for the second factor (the flow's title), when there is one. */
  app?: string
  busy: boolean
  error?: string
  onSubmit: (event: FormEvent, code: string) => void
  otherAccount?: ReactNode
}

/** authentik's TOTP enrollment stage: scan the code (or type the key), then confirm one code. */
export function TotpSetup({ configUrl, app, busy, error, onSubmit, otherAccount }: Props) {
  const [code, setCode] = useState('')
  const [copied, setCopied] = useState<boolean | null>(null)
  const secret = totpSecret(configUrl)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(secret.replace(/ /g, ''))
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  return (
    <AuthLayout
      title="Ative a verificação em duas etapas"
      subtitle={`${app ? `${app} pede` : 'Sua conta pede'} um código do app autenticador. A configuração é feita uma vez só.`}
    >
      <Stack component="form" spacing={2.5} noValidate onSubmit={(e) => onSubmit(e, code.trim())}>
        {error && <Alert severity="error">{error}</Alert>}
        <Typography variant="body2">
          1. No app autenticador (1Password, Google Authenticator, Microsoft Authenticator ou outro), adicione uma conta
          lendo este QR code.
        </Typography>
        <Box
          role="img"
          aria-label="QR code da verificação em duas etapas"
          sx={{ alignSelf: 'center', p: 1.5, bgcolor: '#fff', borderRadius: '12px', lineHeight: 0 }}
        >
          <QRCodeSVG value={configUrl} size={184} marginSize={0} />
        </Box>
        <Stack spacing={1}>
          <Typography variant="body2">Sem câmera? Digite esta chave no app:</Typography>
          <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
            <Box
              component="code"
              aria-label="Chave da verificação em duas etapas"
              sx={{ flex: 1, minWidth: 0, fontSize: 15, overflowWrap: 'anywhere', userSelect: 'all' }}
            >
              {secret}
            </Box>
            <Button size="small" startIcon={<ContentCopy />} onClick={copy}>
              {copied ? 'Copiada' : 'Copiar'}
            </Button>
          </Box>
          {copied === false && (
            <Typography variant="body2" color="error">
              Não foi possível copiar. Selecione a chave e copie à mão.
            </Typography>
          )}
        </Stack>
        <Typography variant="body2">2. Informe o código de 6 dígitos que o app mostra agora.</Typography>
        <TextField
          label="Código"
          autoComplete="one-time-code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          slotProps={{ htmlInput: { inputMode: 'numeric', autoCapitalize: 'none', spellCheck: false } }}
        />
        <Button type="submit" variant="contained" size="large" loading={busy} disabled={!code.trim()}>
          Ativar e continuar
        </Button>
        {otherAccount}
      </Stack>
    </AuthLayout>
  )
}
