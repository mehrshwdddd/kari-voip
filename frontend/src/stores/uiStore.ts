import { create } from 'zustand'

export type ThemeMode = 'light' | 'dark' | 'system'
export type SidebarMode = 'expanded' | 'compact' | 'hover'
export type SidebarDensity = 'comfortable' | 'compact'
export type OperatorPresence = 'available' | 'break' | 'busy' | 'dnd'
export type BrandPaletteKey = 'lime' | 'blue' | 'emerald' | 'violet' | 'amber' | 'rose' | 'cyan' | 'custom'

export interface SavedColorItem {
  id: string
  name: string
  hex: string
}

export const BRAND_PALETTES: Array<{ key: Exclude<BrandPaletteKey, 'custom'>; label: string; hex: string }> = [
  { key: 'lime', label: 'لیمویی نئونی (Obsidian)', hex: '#d9ff66' },
  { key: 'blue', label: 'آبی رویال', hex: '#2563eb' },
  { key: 'emerald', label: 'سبز زمردی', hex: '#059669' },
  { key: 'violet', label: 'بنفش یاقوتی', hex: '#8c7bff' },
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
  savedCustomColors: SavedColorItem[]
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
  addSavedCustomColor: (name: string, hex: string) => void
  removeSavedCustomColor: (id: string) => void
}

const UI_STORAGE_KEY = 'voicereach_ui_v4'

const DEFAULT_PERSISTED: PersistedUISettings = {
  themeMode: 'dark',
  sidebarMode: 'compact',
  sidebarDensity: 'comfortable',
  sidebarShowBadges: true,
  pinnedRoutes: ['/workspace', '/contacts', '/appointments', '/reception-queue', '/tasks'],
  brandPrimaryColor: '#d9ff66',
  brandPalette: 'lime',
  savedCustomColors: [
    { id: 'c-lime', name: 'لیمویی نئونی', hex: '#d9ff66' },
    { id: 'c-lavender', name: 'بنفش مدرن', hex: '#8c7bff' },
    { id: 'c-royal', name: 'آبی رویال', hex: '#2563eb' },
  ],
}

function loadPersisted(): PersistedUISettings {
  try {
    const raw = localStorage.getItem(UI_STORAGE_KEY) || localStorage.getItem('voicereach_ui_v2')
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
  if (brandColor && /^#[0-9A-Fa-f]{6}$/.test(brandColor)) {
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
    savedCustomColors: s.savedCustomColors,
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
    const cleanHex = hex.startsWith('#') ? hex : `#${hex}`
    applyThemeToDom(get().theme, cleanHex, 'custom')
    set((s) => {
      const next: UIState = {
        ...s,
        brandPrimaryColor: cleanHex,
        brandPalette: 'custom',
      }
      savePersisted(extractPersisted(next))
      return { brandPrimaryColor: cleanHex, brandPalette: 'custom' }
    })
  },

  setBrandPalette: (palette) => {
    if (palette === 'custom') {
      applyThemeToDom(get().theme, get().brandPrimaryColor, 'custom')
      set((s) => {
        const next: UIState = { ...s, brandPalette: 'custom' }
        savePersisted(extractPersisted(next))
        return { brandPalette: 'custom' }
      })
      return
    }
    const found = BRAND_PALETTES.find((p) => p.key === palette) || BRAND_PALETTES[0]
    applyThemeToDom(get().theme, found.hex, palette)
    set((s) => {
      const next: UIState = { ...s, brandPalette: palette, brandPrimaryColor: found.hex }
      savePersisted(extractPersisted(next))
      return { brandPalette: palette, brandPrimaryColor: found.hex }
    })
  },

  addSavedCustomColor: (name, hex) => {
    const cleanHex = hex.toLowerCase()
    set((s) => {
      const filtered = s.savedCustomColors.filter((c) => c.hex.toLowerCase() !== cleanHex)
      const savedCustomColors = [
        { id: `c-${Date.now()}`, name: name.trim() || cleanHex, hex: cleanHex },
        ...filtered,
      ].slice(0, 12)
      const next: UIState = {
        ...s,
        savedCustomColors,
        brandPrimaryColor: cleanHex,
        brandPalette: 'custom',
      }
      applyThemeToDom(s.theme, cleanHex, 'custom')
      savePersisted(extractPersisted(next))
      return { savedCustomColors, brandPrimaryColor: cleanHex, brandPalette: 'custom' }
    })
  },

  removeSavedCustomColor: (id) => {
    set((s) => {
      const savedCustomColors = s.savedCustomColors.filter((c) => c.id !== id)
      const next: UIState = { ...s, savedCustomColors }
      savePersisted(extractPersisted(next))
      return { savedCustomColors }
    })
  },
}))
