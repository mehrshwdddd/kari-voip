import { useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '../stores/authStore'
import type { Call } from '../types'

interface UseCallSocketOptions {
  onIncomingCall?: (call: Call) => void
  onCallUpdated?: (call: Call) => void
}

/**
 * Real-time Reverb WebSocket hook with private channel auth and automatic
 * reconnect. When WebSocket is unavailable, `connected` stays false and the
 * pages keep using their existing polling intervals as a fallback.
 */
export function useCallSocket(options?: UseCallSocketOptions) {
  const [connected, setConnected] = useState(false)
  const queryClient = useQueryClient()
  const { user, token } = useAuthStore()
  const optionsRef = useRef(options)
  optionsRef.current = options

  useEffect(() => {
    if (!user || !token) {
      setConnected(false)
      return
    }

    const wsHost = import.meta.env.VITE_REVERB_HOST
    const appKey = import.meta.env.VITE_REVERB_APP_KEY
    if (!wsHost || !appKey) {
      // No Reverb config: keep polling fallback active.
      setConnected(false)
      return
    }

    const scheme =
      import.meta.env.VITE_REVERB_SCHEME || (window.location.protocol === 'https:' ? 'https' : 'http')
    const wsScheme = scheme === 'https' ? 'wss' : 'ws'
    const wsPort = import.meta.env.VITE_REVERB_PORT || (scheme === 'https' ? '443' : '8080')
    const channelName = `private-branch.${user.branch?.id ?? 'central'}`

    let ws: WebSocket | null = null
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null
    let closedByUs = false

    const connect = () => {
      try {
        ws = new WebSocket(
          `${wsScheme}://${wsHost}:${wsPort}/app/${appKey}?protocol=7&client=js&version=8.4.0`
        )

        ws.onmessage = async (event) => {
          try {
            const parsed = JSON.parse(event.data)

            if (parsed.event === 'pusher:connection_established') {
              const data =
                typeof parsed.data === 'string' ? JSON.parse(parsed.data) : parsed.data
              const socketId = data?.socket_id
              if (!socketId) return

              const authRes = await fetch('/api/v1/broadcasting/auth', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  Accept: 'application/json',
                  Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                  socket_id: socketId,
                  channel_name: channelName,
                }),
              })

              if (!authRes.ok) {
                throw new Error(`Channel auth failed (${authRes.status})`)
              }

              const authData = await authRes.json()
              ws?.send(
                JSON.stringify({
                  event: 'pusher:subscribe',
                  data: { channel: channelName, auth: authData.auth },
                })
              )
              return
            }

            if (parsed.event === 'pusher_internal:subscription_succeeded') {
              setConnected(true)
              return
            }

            if (parsed.event === 'pusher:error') {
              setConnected(false)
              return
            }

            if (parsed.event?.startsWith('call.')) {
              const payload =
                typeof parsed.data === 'string' ? JSON.parse(parsed.data) : parsed.data
              queryClient.invalidateQueries({ queryKey: ['active-calls'] })
              queryClient.invalidateQueries({ queryKey: ['calls-history'] })

              if (parsed.event === 'call.started' && payload?.call && optionsRef.current?.onIncomingCall) {
                optionsRef.current.onIncomingCall(payload.call)
              } else if (payload?.call && optionsRef.current?.onCallUpdated) {
                optionsRef.current.onCallUpdated(payload.call)
              }
            }
          } catch {
            // Ignore malformed socket frames; polling remains active.
          }
        }

        ws.onclose = () => {
          setConnected(false)
          if (!closedByUs) {
            reconnectTimer = setTimeout(connect, 5000)
          }
        }

        ws.onerror = () => {
          setConnected(false)
          ws?.close()
        }
      } catch {
        setConnected(false)
        if (!closedByUs) {
          reconnectTimer = setTimeout(connect, 5000)
        }
      }
    }

    connect()

    return () => {
      closedByUs = true
      if (reconnectTimer) clearTimeout(reconnectTimer)
      if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) {
        ws.close()
      }
    }
  }, [user, token, queryClient])

  return { connected }
}
