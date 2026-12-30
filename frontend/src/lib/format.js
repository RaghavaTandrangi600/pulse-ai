// Category identity colours. Two sets, because a hue that reads well on navy
// is too pale on white and vice versa.
const DARK = {
  AI:          { color: '#8f7dff', glyph: '\u2726' },
  Security:    { color: '#f2708a', glyph: '\u26A1' },
  Startups:    { color: '#f2c14e', glyph: '\u25B2' },
  Hardware:    { color: '#38cfe0', glyph: '\u25A3' },
  'Dev Tools': { color: '#3ecf9a', glyph: '\u2318' },
  Space:       { color: '#6ba6ff', glyph: '\u2727' },
  Policy:      { color: '#e07bf0', glyph: '\u00A7' },
  Science:     { color: '#a3e635', glyph: '\u269B' },
  Gadgets:     { color: '#c9a6ff', glyph: '\u25C9' }
}

const LIGHT = {
  AI:          { color: '#5a48dd', glyph: '\u2726' },
  Security:    { color: '#c33d5a', glyph: '\u26A1' },
  Startups:    { color: '#a5720c', glyph: '\u25B2' },
  Hardware:    { color: '#0e7f8c', glyph: '\u25A3' },
  'Dev Tools': { color: '#0e8a63', glyph: '\u2318' },
  Space:       { color: '#2b62c4', glyph: '\u2727' },
  Policy:      { color: '#a03bb8', glyph: '\u00A7' },
  Science:     { color: '#4f7f00', glyph: '\u269B' },
  Gadgets:     { color: '#7a4bc4', glyph: '\u25C9' }
}

export const styleFor = (cat, theme = 'dark') => {
  const set = theme === 'light' ? LIGHT : DARK
  return set[cat] || set.AI
}

export function timeAgo(iso) {
  const then = new Date(iso).getTime()
  const mins = Math.max(1, Math.round((Date.now() - then) / 60000))
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.round(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.round(hrs / 24)
  return days === 1 ? 'yesterday' : `${days}d ago`
}

export function clock(iso) {
  return new Date(iso).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
}

export function prettyDate(iso) {
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
}

export function shortNum(n) {
  if (n >= 1000) return (n / 1000).toFixed(1).replace('.0', '') + 'k'
  return String(n)
}

export const SENTIMENT_COLOR = {
  dark: { Positive: '#3ecf9a', Negative: '#f2708a', Mixed: '#f2c14e', Neutral: '#8e9ab2' },
  light: { Positive: '#0e8a63', Negative: '#c33d5a', Mixed: '#a5720c', Neutral: '#59637e' }
}

export const sentimentColor = (label, theme = 'dark') =>
  (theme === 'light' ? SENTIMENT_COLOR.light : SENTIMENT_COLOR.dark)[label] || 'var(--muted)'
