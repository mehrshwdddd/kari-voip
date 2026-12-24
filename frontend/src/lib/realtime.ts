import Echo from 'laravel-echo'
import Pusher from 'pusher-js'

type EchoChannelLike = {
  listen: (event: string, handler: (...args: unknown[]) => void) => void
  stopListening: (event: string, handler: (...args: unknown[]) => void) => void
}

interface EchoLike {
  private: (channel: string) => unknown
}

let echoInstance: EchoLike | null = null

function authToken(): string | null {
  try {
    const raw = sessionStorage.getItem('voicereach_auth')
    if (!raw) return null
    const parsed = JSON.parse(raw) as { token?: string }
    return parsed.token ?? null
  } catch {
    return null
  }
}

function getEcho(): EchoLike | null {
  const key = import.meta.env.VITE_REVERB_APP_KEY as string | undefined
  if (!key) return null
  if (echoInstance) return echoInstance

  ;(window as unknown as { Pusher: typeof Pusher }).Pusher = Pusher

  const scheme = (import.meta.env.VITE_REVERB_SCHEME as string | undefined) || 'http'
  const port = Number(import.meta.env.VITE_REVERB_PORT || 8080)
  const apiBase = (import.meta.env.VITE_API_URL as string | undefined) || '/api/v1'
  const token = authToken()

  echoInstance = new Echo({
    broadcaster: 'reverb',
    key,
    wsHost: (import.meta.env.VITE_REVERB_HOST as string | undefined) || window.location.hostname,
    wsPort: port,
    wssPort: port,
    forceTLS: scheme === 'https',
    enabledTransports: ['ws', 'wss'],
    authEndpoint: `${apiBase.replace(/\/$/, '')}/broadcasting/auth`,
    auth: token
      ? { headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' } }
      : undefined,
  } as never) as unknown as EchoLike

  return echoInstance
}

/**
 * Subscribe to live appointment changes on the branch Reverb channel.
 * Returns a no-op cleanup when Reverb env vars are not configured (the page
 * still refreshes through react-query polling).
 */
export function subscribeToBranchAppointments(
  branchId: number | string | null | undefined,
  handler: () => void
): () => void {
  const echo = getEcho()
  if (!echo) return () => {}

  const branch = branchId === null || branchId === undefined || branchId === '' ? 'central' : String(branchId)
  try {
    const channel = echo.private(`branch.${branch}`) as unknown as EchoChannelLike
    channel.listen('.appointment.changed', handler)
    return () => {
      try {
        channel.stopListening('.appointment.changed', handler)
      } catch {
        // ignore cleanup failures
      }
    }
  } catch {
    return () => {}
  }
}
