import { chartTheme } from './theme.js'

// Kept for callers that need a fixed palette; components read chartTheme(theme)
// so the series colours follow the active theme.
export const SERIES_COLORS = chartTheme('dark').series
