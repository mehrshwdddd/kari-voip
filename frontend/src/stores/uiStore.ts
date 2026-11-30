import { create } from 'zustand'

export type ThemeMode = 'light' | 'dark' | 'system'
export type SidebarMode = 'expanded' | 'compact' | 'hover'
export type SidebarDensity = 'comfortable' | 'compact'
export type OperatorPresence = 'available' | 'break' | 'busy' | 'dnd'
export type BrandPaletteKey = 'blue' | 'emerald' | 'violet' | 'amber' | 'rose' | 'cyan'

export const BRAND_PALETTES: Array<{ key: BrandPaletteKey; label: string; hex: string }> = [
  { key: 'blue', label: 'آبی رویال', hex: '#2563eb' },
  { key: 'emerald', label: 'سبز زمردی', hex: '#059669' },
  { key: 'violet', label: 'بنفش یاقوتی', hex: '#7c3aed' },
  { key: 'cyan', label: 'فیروزه‌ای مدرن', hex: '#0891b2' },
  { key: 'amber', label: 'طلایی کهربایی', hex: '#d97706' },
  { key: 'rose', label: 'سرخابی سازمانی', hex: '#e11d48' },
]

interface PersistedUISettings {
  themeMode: ThemeMode
  sidebarMode: SidebarMode
  sidebarDensity: SidebarDensity
  sidebarShowBadges: boolean
  pinnedRoutes: string[]
  brandPrimaryColor: string
  brandPalette: BrandPaletteKey
}

interface UIState extends PersistedUISettings {
  theme: 'light' | 'dark'
  sidebarCollapsed: boolean
  toggleSidebar: () => void
  setThemeMode: (mode: ThemeMode) => void
  toggleTheme: () => void
  syncResolvedTheme: () => void

  mobileDrawerOpen: boolean
  setMobileDrawerOpen: (open: boolean) => void
  setSidebarMode: (mode: SidebarMode) => void
  setSidebarDensity: (density: SidebarDensity) => void
  setSidebarShowBadges: (show: boolean) => void
  togglePinnedRoute: (path: string) => void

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
  setBrandPalette: (palette: BrandPaletteKey) => void
}

const UI_STORAGE_KEY = 'voicereach_ui_v2'

const DEFAULT_PERSISTED: PersistedUISettings = {
  themeMode: 'light',
  sidebarMode: 'expanded',
  sidebarDensity: 'comfortable',
  sidebarShowBadges: true,
  pinnedRoutes: ['/workspace', '/contacts', '/appointments'],
  brandPrimaryColor: '#2563eb',
  brandPalette: 'blue',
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

export function applyThemeToDom(
  resolved: 'light' | 'dark',
  brandColor?: string,
  palette: BrandPaletteKey = 'blue'
) {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  root.classList.toggle('dark', resolved === 'dark')
  root.setAttribute('data-theme', resolved)
  root.setAttribute('data-brand', palette)
  root.style.colorScheme = resolved
  if (brandColor) {
    root.style.setProperty('--color-primary', brandColor)
    root.style.setProperty('--accent', brandColor)
  }
}

const initial = loadPersisted()
const initialResolved = resolveTheme(initial.themeMode)
applyThemeToDom(initialResolved, initial.brandPrimaryColor, initial.brandPalette)

function extractPersisted(s: UIState): PersistedUISettings {
  return {
    themeMode: s.themeMode,
    sidebarMode: s.sidebarMode,
    sidebarDensity: s.sidebarDensity,
    sidebarShowBadges: s.sidebarShowBadges,
    pinnedRoutes: s.pinnedRoutes,
    brandPrimaryColor: s.brandPrimaryColor,
    brandPalette: s.brandPalette,
  }
}

export const useUIStore = create<UIState>((set, get) => ({
  ...initial,
  theme: initialResolved,
  sidebarCollapsed: initial.sidebarMode === 'compact',

  mobileDrawerOpen: false,
  setMobileDrawerOpen: (open) => set({ mobileDrawerOpen: open }),

  toggleSidebar: () => {
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      set((s) => ({ mobileDrawerOpen: !s.mobileDrawerOpen }))
      return
    }
    const nextMode: SidebarMode = get().sidebarMode === 'compact' ? 'expanded' : 'compact'
    get().setSidebarMode(nextMode)
  },

  setThemeMode: (mode) => {
    const resolved = resolveTheme(mode)
    applyThemeToDom(resolved, get().brandPrimaryColor, get().brandPalette)
    set((s) => {
      const next = { ...s, themeMode: mode, theme: resolved }
      savePersisted(extractPersisted(next))
      return { themeMode: mode, theme: resolved }
    })
  },

  toggleTheme: () => {
    const nextMode: ThemeMode = get().theme === 'dark' ? 'light' : 'dark'
    get().setThemeMode(nextMode)
  },

  syncResolvedTheme: () => {
    const resolved = resolveTheme(get().themeMode)
    applyThemeToDom(resolved, get().brandPrimaryColor, get().brandPalette)
    set({ theme: resolved })
  },

  setSidebarMode: (mode) => {
    set((s) => {
      const next = { ...s, sidebarMode: mode }
      savePersisted(extractPersisted(next))
      return { sidebarMode: mode, sidebarCollapsed: mode === 'compact' }
    })
  },

  setSidebarDensity: (density) => {
    set((s) => {
      const next = { ...s, sidebarDensity: density }
      savePersisted(extractPersisted(next))
      return { sidebarDensity: density }
    })
  },

  setSidebarShowBadges: (show) => {
    set((s) => {
      const next = { ...s, sidebarShowBadges: show }
      savePersisted(extractPersisted(next))
      return { sidebarShowBadges: show }
    })
  },

  togglePinnedRoute: (path) => {
    set((s) => {
      const exists = s.pinnedRoutes.includes(path)
      const pinnedRoutes = exists
        ? s.pinnedRoutes.filter((p) => p !== path)
        : [...s.pinnedRoutes, path]
      const next = { ...s, pinnedRoutes }
      savePersisted(extractPersisted(next))
      return { pinnedRoutes }
    })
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
    applyThemeToDom(get().theme, hex, get().brandPalette)
    set((s) => {
      const next = { ...s, brandPrimaryColor: hex }
      savePersisted(extractPersisted(next))
      return { brandPrimaryColor: hex }
    })
  },

  setBrandPalette: (palette) => {
    const found = BRAND_PALETTES.find((p) => p.key === palette) || BRAND_PALETTES[0]
    applyThemeToDom(get().theme, found.hex, palette)
    set((s) => {
      const next = { ...s, brandPalette: palette, brandPrimaryColor: found.hex }
      savePersisted(extractPersisted(next))
      return { brandPalette: palette, brandPrimaryColor: found.hex }
    })
  },
}))
