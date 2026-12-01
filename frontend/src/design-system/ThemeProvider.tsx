import React, { useEffect } from 'react'
import { Toast } from '@heroui/react'
import { applyThemeToDom, useUIStore } from '../stores/uiStore'

interface ThemeProviderProps {
  children: React.ReactNode
}

export const ThemeProvider: React.FC<ThemeProviderProps> = ({ children }) => {
  const { themeMode, theme, setThemeMode, brandPrimaryColor, brandPalette } = useUIStore()

  useEffect(() => {
    applyThemeToDom(theme, brandPrimaryColor, brandPalette)
  }, [theme, brandPrimaryColor, brandPalette])

  useEffect(() => {
    if (themeMode !== 'system') return
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => setThemeMode('system')
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [themeMode, setThemeMode])

  return (
    <>
      {children}
      <Toast.Provider placement="bottom start" maxVisibleToasts={4} />
    </>
  )
}
