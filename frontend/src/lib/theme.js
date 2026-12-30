import { createContext, useContext } from 'react'

const KEY = 'pulse.theme'

export const ThemeContext = createContext('dark')

export const readTheme = () => {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved === 'light' || saved === 'dark') return saved
  } catch (e) {
    /* storage unavailable */
  }
  return 'dark'
}

export const applyTheme = (theme) => {
  document.documentElement.setAttribute('data-theme', theme)
  try {
    localStorage.setItem(KEY, theme)
  } catch (e) {
    /* storage unavailable */
  }
}

export const useThemeMode = () => useContext(ThemeContext)

// Chart colours cannot come from CSS variables inside SVG attributes, so the
// two themes carry their own small palette.
const SERIES = {
  dark: ['#8f7dff', '#38cfe0', '#a3e635', '#f2c14e', '#f2708a', '#6ba6ff', '#e07bf0', '#3ecf9a'],
  light: ['#5a48dd', '#0e8f9e', '#4f7f00', '#a5720c', '#c33d5a', '#2b62c4', '#a03bb8', '#0e8a63']
}

const TOKENS = {
  dark: {
    grid: 'rgba(201, 210, 227, 0.08)',
    axis: '#6b7691',
    tooltipBg: '#0f1729',
    tooltipBorder: '#2a3754',
    tooltipText: '#f3f6fc'
  },
  light: {
    grid: 'rgba(20, 30, 60, 0.08)',
    axis: '#7b85a0',
    tooltipBg: '#ffffff',
    tooltipBorder: '#cdd5e6',
    tooltipText: '#0c1327'
  }
}

export const chartTheme = (theme) => {
  const mode = theme === 'light' ? 'light' : 'dark'
  return { series: SERIES[mode], ...TOKENS[mode] }
}
