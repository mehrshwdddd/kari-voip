import React, { useEffect } from 'react'
import { useUIStore } from '../stores/uiStore'

interface ThemeProviderProps {
  children: React.ReactNode
}

/**
 * Enterprise ThemeProvider (HeroUI v3 + Tailwind CSS v4)
 * - Syncs `themeMode` ('light' | 'dark' | 'system') to `<html class="dark">` and `data-theme`
 * - Listens to OS `prefers-color-scheme: dark` when in 'system' mode
 * - Applies white-label `brandPrimaryColor` CSS variable dynamically
 */
export const ThemeProvider: React.FC<ThemeProviderProps> = ({ children }) => {
  const { themeMode, theme, setThemeMode, brandPrimaryColor } = useUIStore()

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', theme === 'dark')
    root.setAttribute('data-theme', theme)
    root.style.colorScheme = theme
  }, [theme])

  useEffect(() => {
    if (themeMode !== 'system') return
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => setThemeMode('system')
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [themeMode, setThemeMode])

  useEffect(() => {
    if (brandPrimaryColor) {
      document.documentElement.style.setProperty('--color-primary', brandPrimaryColor)
    }
  }, [brandPrimaryColor])

  return <>{children}</>
}
