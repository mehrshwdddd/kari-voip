import { create } from 'zustand'
import { useUIStore } from './uiStore'

export type SoftphoneCallState = 'idle' | 'ringing' | 'connected'

interface SoftphoneStoreState {
  activeLine: 1 | 2
  dialNumber: string
  callState: SoftphoneCallState
  muted: boolean
  held: boolean
  recording: boolean
  recentCalls: string[]
  setActiveLine: (line: 1 | 2) => void
  setDialNumber: (num: string) => void
  appendDigit: (digit: string) => void
  backspace: () => void
  setCallState: (state: SoftphoneCallState) => void
  toggleMuted: () => void
  toggleHeld: () => void
  toggleRecording: () => void
  pushRecent: (num: string) => void
  dialFromWorkspace: (phone: string) => void
}

export const useSoftphoneStore = create<SoftphoneStoreState>((set) => ({
  activeLine: 1,
  dialNumber: '',
  callState: 'idle',
  muted: false,
  held: false,
  recording: true,
  recentCalls: ['09121234567', '02191001234'],

  setActiveLine: (activeLine) => set({ activeLine }),
  setDialNumber: (dialNumber) => set({ dialNumber }),
  appendDigit: (digit) =>
    set((s) => ({
      dialNumber: s.dialNumber.length < 18 ? s.dialNumber + digit : s.dialNumber,
    })),
  backspace: () => set((s) => ({ dialNumber: s.dialNumber.slice(0, -1) })),
  setCallState: (callState) =>
    set((s) => ({
      callState,
      ...(callState === 'idle' ? { muted: false, held: false } : {}),
    })),
  toggleMuted: () => set((s) => ({ muted: !s.muted })),
  toggleHeld: () => set((s) => ({ held: !s.held })),
  toggleRecording: () => set((s) => ({ recording: !s.recording })),
  pushRecent: (num) =>
    set((s) => ({
      recentCalls: [num, ...s.recentCalls.filter((n) => n !== num)].slice(0, 8),
    })),
  dialFromWorkspace: (phone) => {
    const clean = phone.replace(/[^0-9*#+]/g, '')
    set((s) => ({
      dialNumber: clean,
      recentCalls: clean
        ? [clean, ...s.recentCalls.filter((n) => n !== clean)].slice(0, 8)
        : s.recentCalls,
    }))
    useUIStore.getState().setSoftphoneOpen(true)
  },
}))
