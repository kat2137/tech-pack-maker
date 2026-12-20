export const Logo = ({ size = 28 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" aria-label="Tech Pack Generator">
    <rect x="1" y="1" width="62" height="62" rx="14" fill="#12284D" stroke="#25426F" />
    <path d="M16 46 L16 22 L28 22 L32 28 L36 22 L48 22" fill="none" stroke="#7DDCC4" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
    <line x1="32" y1="28" x2="32" y2="46" stroke="#7DDCC4" strokeWidth="2" strokeDasharray="3 3" />
    <circle cx="32" cy="46" r="4" fill="#7DDCC4" />
  </svg>
)

export const Half = () => (
  <svg width="11" height="11" viewBox="0 0 12 12" style={{ flex: 'none' }} aria-hidden>
    <circle cx="6" cy="6" r="5" fill="none" stroke="currentColor" strokeWidth="1.4" />
    <path d="M6 1 A5 5 0 0 0 6 11 Z" fill="currentColor" />
  </svg>
)

export const Folder = () => (
  <svg width="16" height="14" viewBox="0 0 16 14" aria-hidden>
    <path d="M1 3 Q1 1.5 2.5 1.5 H6 L7.5 3.5 H13.5 Q15 3.5 15 5 V11.5 Q15 13 13.5 13 H2.5 Q1 13 1 11.5 Z" fill="none" stroke="currentColor" strokeWidth="1.3" />
  </svg>
)

export const Gear = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z" />
  </svg>
)

export const UploadArrow = ({ size = 44 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 54 54" aria-hidden>
    <rect x="1" y="1" width="52" height="52" rx="12" fill="#0A1A35" stroke="#3F6F66" />
    <path d="M27 36 V18 M19 25 L27 17 L35 25" fill="none" stroke="#7DDCC4" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

const RailIcon = ({ children }: { children: React.ReactNode }) => (
  <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{children}</svg>
)
export const PointerIcon = () => <RailIcon><path d="M4 3 L14 9 L9.5 10.2 L7.5 14.5 Z" /></RailIcon>
export const ArrowIcon = () => <RailIcon><path d="M3 15 L14 4 M8 4 H14 V10" /></RailIcon>
export const FabricIcon = () => <RailIcon><path d="M3 3 H15 V15 H3 Z M3 9 L9 3 M3 15 L15 3 M9 15 L15 9" /></RailIcon>
export const PenIcon = () => <RailIcon><path d="M3 15 L4 11.5 L12.5 3 L15 5.5 L6.5 14 Z M10.8 4.7 L13.3 7.2" /></RailIcon>
export const LensIcon = () => <RailIcon><circle cx="8" cy="8" r="4.8" /><path d="M11.6 11.6 L15.5 15.5 M8 6 V10 M6 8 H10" /></RailIcon>
export const LibraryIcon = () => <RailIcon><path d="M3 3 H7.5 V7.5 H3 Z M10.5 3 H15 V7.5 H10.5 Z M3 10.5 H7.5 V15 H3 Z M12.75 10.5 V15 M10.5 12.75 H15" /></RailIcon>
export const RulerIcon = () => <RailIcon><path d="M2.5 9 H15.5 M5 6.5 L2.5 9 L5 11.5 M13 6.5 L15.5 9 L13 11.5" /></RailIcon>
