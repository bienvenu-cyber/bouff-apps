// Journal silencieux des plantages d'écran de l'appli client.
// Envoie l'erreur réelle à la base BOUFF (table app_boot_logs, écriture seule)
// pour connaître la cause exacte sans avoir le téléphone en main.
// Volontairement sans dépendance (fetch seulement) : ne doit jamais planter.
import { Platform } from 'react-native'

const URL_BASE =
  process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://txyqwlatzlkurjrnlxhe.supabase.co'
const KEY =
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  'sb_publishable_mL30STWaoMLv30cWEZnI8g_e_WZn8j3'

const SESSION = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
const MAX_EVENTS = 20
let sent = 0

function device() {
  try {
    const c = Platform.constants || {}
    return [Platform.OS, String(Platform.Version), c.Brand, c.Model]
      .filter(Boolean)
      .join(' ')
      .slice(0, 200)
  } catch (_e) {
    return String(Platform.OS)
  }
}

function build() {
  try {
    const config = require('expo-constants').default?.expoConfig || {}
    const code = config.android?.versionCode || config.ios?.buildNumber || ''
    return `client-${config.version || '?'}-${code}`.slice(0, 60)
  } catch (_e) {
    return 'client'
  }
}

export function logScreenCrash(screen, error, componentStack) {
  try {
    if (sent >= MAX_EVENTS) return
    sent += 1
    const text = [
      `${error?.name || 'Error'}: ${error?.message || String(error)}`,
      String(componentStack || '').trim().split('\n').slice(0, 12).join('\n'),
      String(error?.stack || '')
    ].join('\n').slice(0, 2000)
    fetch(`${URL_BASE}/rest/v1/app_boot_logs`, {
      method: 'POST',
      headers: { apikey: KEY, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify({
        app: 'client',
        session_id: SESSION,
        stage: `crash ${screen || 'app'}`.slice(0, 80),
        message: text,
        device: device(),
        build: build()
      })
    }).catch(() => {})
  } catch (_e) {
    // ne jamais bloquer l'appli
  }
}
