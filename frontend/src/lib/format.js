export const CATEGORY_STYLE = {
  AI:         { color: '#8B7BFF', from: '#3B2E86', to: '#1B1440', glyph: '\u2726' },
  Security:   { color: '#FB7185', from: '#5B1E2E', to: '#220C13', glyph: '\u26A1' },
  Startups:   { color: '#FBBF24', from: '#5A4110', to: '#221806', glyph: '\u25B2' },
  Hardware:   { color: '#22D3EE', from: '#0E4A57', to: '#06222A', glyph: '\u25A3' },
  'Dev Tools':{ color: '#34D399', from: '#0F4A3A', to: '#062219', glyph: '\u2318' },
  Space:      { color: '#60A5FA', from: '#1B3A6B', to: '#0A1730', glyph: '\u2727' },
  Policy:     { color: '#F472B6', from: '#4F1D3C', to: '#1F0A18', glyph: '\u00A7' },
  Science:    { color: '#A3E635', from: '#3A4A12', to: '#161F06', glyph: '\u269B' },
  Gadgets:    { color: '#E879F9', from: '#4A1B57', to: '#1D0A22', glyph: '\u25C9' }
}

export const styleFor = (cat) => CATEGORY_STYLE[cat] || CATEGORY_STYLE.AI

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

export const SENTIMENT_COLOR = { Positive: '#34D399', Negative: '#FB7185', Mixed: '#FBBF24', Neutral: '#8B97AE' }
