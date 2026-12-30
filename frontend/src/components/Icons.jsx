const S = ({ children, ...p }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...p}>
    {children}
  </svg>
)

export const IconPulse = (p) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" {...p}>
    <path d="M2 13h4l2.5-7 4 14L16 11h6" />
  </svg>
)
export const IconGrid = (p) => <S {...p}><rect x="3" y="3" width="7" height="7" rx="2" /><rect x="14" y="3" width="7" height="7" rx="2" /><rect x="3" y="14" width="7" height="7" rx="2" /><rect x="14" y="14" width="7" height="7" rx="2" /></S>
export const IconFeed = (p) => <S {...p}><path d="M4 5h16M4 12h16M4 19h10" /></S>
export const IconTrend = (p) => <S {...p}><path d="M3 17l6-6 4 4 7-7" /><path d="M14 8h6v6" /></S>
export const IconBookmark = (p) => <S {...p}><path d="M6 4h12v17l-6-4-6 4z" /></S>
export const IconSearch = (p) => <S {...p}><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></S>
export const IconRefresh = (p) => <S {...p}><path d="M21 12a9 9 0 1 1-3-6.7" /><path d="M21 4v5h-5" /></S>
export const IconSend = (p) => <S {...p}><path d="M4 12l16-8-6 16-2.5-6.5z" /></S>
export const IconClose = (p) => <S {...p}><path d="M6 6l12 12M18 6L6 18" /></S>
export const IconBolt = (p) => <S {...p}><path d="M13 2L4 14h6l-1 8 9-12h-6z" /></S>
export const IconClock = (p) => <S {...p}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3.5 2" /></S>
export const IconChat = (p) => <S {...p}><path d="M21 12a8 8 0 0 1-8 8H7l-4 3V12a8 8 0 0 1 8-8h2a8 8 0 0 1 8 8z" /></S>
export const IconLink = (p) => <S {...p}><path d="M10 13a5 5 0 0 0 7 0l2-2a5 5 0 0 0-7-7l-1 1" /><path d="M14 11a5 5 0 0 0-7 0l-2 2a5 5 0 0 0 7 7l1-1" /></S>
export const IconSpark = (p) => <S {...p}><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" /></S>
export const IconLayers = (p) => <S {...p}><path d="M12 3l9 5-9 5-9-5z" /><path d="M3 13l9 5 9-5" /></S>
export const IconTarget = (p) => <S {...p}><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="3" /></S>

export const IconSun = (p) => <S {...p}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></S>
export const IconMoon = (p) => <S {...p}><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a7 7 0 1 0 10.5 10.5z" /></S>
export const IconArrowUp = (p) => <S {...p}><path d="M12 19V5M6 11l6-6 6 6" /></S>
export const IconArrowRight = (p) => <S {...p}><path d="M5 12h14M13 6l6 6-6 6" /></S>
