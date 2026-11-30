import { create } from 'zustand'

export type ThemeMode = 'light' | 'dark' | 'system'
export type SidebarMode = 'expanded' | 'compact' | 'hover'
export type SidebarDensity = 'comfortable' | 'compact'
export type OperatorPresence = 'available' | 'break' | 'busy' | 'dnd'

interface PersistedUISettings {
  themeMode: ThemeMode
  sidebarMode: SidebarMode
  sidebarDensity: SidebarDensity
  sidebarShowBadges: boolean
  pinnedRoutes: string[]
  brandPrimaryColor: string
}

interface UIState extends PersistedUISettings {
  // Backward-compatible computed helpers
  theme: 'light' | 'dark'
  sidebarCollapsed: boolean
  toggleSidebar: () => void
  setThemeMode: (mode: ThemeMode) => void
  toggleTheme: () => void
  syncResolvedTheme: () => void

  // Sidebar & mobile drawer controls
  mobileDrawerOpen: boolean
  setMobileDrawerOpen: (open: boolean) => void
  setSidebarMode: (mode: SidebarMode) => void
  setSidebarDensity: (density: SidebarDensity) => void
  setSidebarShowBadges: (show: boolean) => void
  togglePinnedRoute: (path: string) => void

  // Workspace & Presence controls
  commandPaletteOpen: boolean
  setCommandPaletteOpen: (open: boolean) => void
  softphoneOpen: boolean
  setSoftphoneOpen: (open: boolean) => void
  activeBranchId: number | null
  setActiveBranchId: (id: number | null) => void
  operatorPresence: OperatorPresence
  presenceSince: number
  setOperatorPresence: (status: OperatorPresence) => void
  setBrandPrimaryColor: (hex: string) => void
}

const UI_STORAGE_KEY = 'voicereach_ui_v2'

const DEFAULT_PERSISTED: PersistedUISettings = {
  themeMode: 'light',
  sidebarMode: 'expanded',
  sidebarDensity: 'comfortable',
  sidebarShowBadges: true,
  pinnedRoutes: ['/workspace', '/contacts', '/appointments'],
  brandPrimaryColor: '#2563EB',
}

function loadPersisted(): PersistedUISettings {
  try {
    const raw = localStorage.getItem(UI_STORAGE_KEY)
    if (raw) {
      return { ...DEFAULT_PERSISTED, ...JSON.parse(raw) }
    }
  } catch {
    // Ignore invalid JSON
  }
  return DEFAULT_PERSISTED
}

function savePersisted(next: PersistedUISettings) {
  try {
    localStorage.setItem(UI_STORAGE_KEY, JSON.stringify(next))
  } catch {
    // Ignore storage quota errors
  }
}

export function resolveTheme(mode: ThemeMode): 'light' | 'dark' {
  if (mode === 'dark') return 'dark'
  if (mode === 'light') return 'light'
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
    return 'dark'
  }
  return 'light'
}

export function applyThemeToDom(resolved: 'light' | 'dark', brandColor?: string) {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  if (resolved === 'dark') {
    root.classList.add('dark')
  } else {
    root.classList.remove('dark')
  }
  if (brandColor) {
    root.style.setProperty('--color-primary', brandColor)
  }
}

const initial = loadPersisted()
const initialResolved = resolveTheme(initial.themeMode)
applyThemeToDom(initialResolved, initial.brandPrimaryColor)

export const useUIStore = create<UIState>((set, get) => ({
  ...initial,
  theme: initialResolved,
  sidebarCollapsed: initial.sidebarMode === 'compact',

  mobileDrawerOpen: false,
  setMobileDrawerOpen: (open) => set({ mobileDrawerOpen: open }),

  toggleSidebar: () => {
    // On mobile (<768px), toggle the mobile drawer; on desktop, toggle expanded/compact
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      set((s) => ({ mobileDrawerOpen: !s.mobileDrawerOpen }))
      return
    }
    const nextMode: SidebarMode = get().sidebarMode === 'compact' ? 'expanded' : 'compact'
    get().setSidebarMode(nextMode)
  },

  setSidebarMode: (mode) => {
    const state = get()
    const nextPersisted: PersistedUISettings = {
      themeMode: state.themeMode,
      sidebarMode: mode,
      sidebarDensity: state.sidebarDensity,
      sidebarShowBadges: state.sidebarShowBadges,
      pinnedRoutes: state.pinnedRoutes,
      brandPrimaryColor: state.brandPrimaryColor,
    }
    savePersisted(nextPersisted)
    set({ sidebarMode: mode, sidebarCollapsed: mode === 'compact' })
  },

  setSidebarDensity: (density) => {
    const state = get()
    savePersisted({
      themeMode: state.themeMode,
      sidebarMode: state.sidebarMode,
      sidebarDensity: density,
      sidebarShowBadges: state.sidebarShowBadges,
      pinnedRoutes: state.pinnedRoutes,
      brandPrimaryColor: state.brandPrimaryColor,
    })
    set({ sidebarDensity: density })
  },

  setSidebarShowBadges: (show) => {
    const state = get()
    savePersisted({
      themeMode: state.themeMode,
      sidebarMode: state.sidebarMode,
      sidebarDensity: state.sidebarDensity,
      sidebarShowBadges: show,
      pinnedRoutes: state.pinnedRoutes,
      brandPrimaryColor: state.brandPrimaryColor,
    })
    set({ sidebarShowBadges: show })
  },

  togglePinnedRoute: (path) => {
    const state = get()
    const exists = state.pinnedRoutes.includes(path)
    const pinnedRoutes = exists
      ? state.pinnedRoutes.filter((p) => p !== path)
      : [...state.pinnedRoutes, path]
    savePersisted({
      themeMode: state.themeMode,
      sidebarMode: state.sidebarMode,
      sidebarDensity: state.sidebarDensity,
      sidebarShowBadges: state.sidebarShowBadges,
      pinnedRoutes,
      brandPrimaryColor: state.brandPrimaryColor,
    })
    set({ pinnedRoutes })
  },

  setThemeMode: (mode) => {
    const state = get()
    const resolved = resolveTheme(mode)
    applyThemeToDom(resolved, state.brandPrimaryColor)
    savePersisted({
      themeMode: mode,
      sidebarMode: state.sidebarMode,
      sidebarDensity: state.sidebarDensity,
      sidebarShowBadges: state.sidebarShowBadges,
      pinnedRoutes: state.pinnedRoutes,
      brandPrimaryColor: state.brandPrimaryColor,
    })
    set({ themeMode: mode, theme: resolved })
  },

  toggleTheme: () => {
    const next: ThemeMode = get().theme === 'dark' ? 'light' : 'dark'
    get().setThemeMode(next)
  },

  syncResolvedTheme: () => {
    const state = get()
    const resolved = resolveTheme(state.themeMode)
    applyThemeToDom(resolved, state.brandPrimaryColor)
    set({ theme: resolved })
  },

  commandPaletteOpen: false,
  setCommandPaletteOpen: (open) => set({ commandPaletteOpen: open }),

  softphoneOpen: false,
  setSoftphoneOpen: (open) => set({ softphoneOpen: open }),

  activeBranchId: null,
  setActiveBranchId: (id) => set({ activeBranchId: id }),

  operatorPresence: 'available',
  presenceSince: Date.now(),
  setOperatorPresence: (status) => set({ operatorPresence: status, presenceSince: Date.now() }),

  setBrandPrimaryColor: (hex) => {
    const state = get()
    applyThemeToDom(state.theme, hex)
    savePersisted({
      themeMode: state.themeMode,
      sidebarMode: state.sidebarMode,
      sidebarDensity: state.sidebarDensity,
      sidebarShowBadges: state.sidebarShowBadges,
      pinnedRoutes: state.pinnedRoutes,
      brandPrimaryColor: hex,
    })
    set({ brandPrimaryColor: hex })
  },
}))
