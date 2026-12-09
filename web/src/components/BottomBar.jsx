import Icon from './Icon.jsx'

// Fixed bottom navigation (mentor feedback): the 4 main places, always one tap away.
export const TABS = [
  { id: 'home', label: 'ตรวจข้อความ', icon: 'message' },
  { id: 'media', label: 'รูป/คลิป', icon: 'image' },
  { id: 'learn', label: 'รู้ทัน AI', icon: 'book' },
  { id: 'quiz', label: 'ควิซ', icon: 'quiz' },
]

// Which tab lights up for a screen (the check flow belongs to "ตรวจข้อความ").
export function tabFor(screen) {
  if (['home', 'checking', 'pick', 'result'].includes(screen)) return 'home'
  return TABS.some((t) => t.id === screen) ? screen : null
}

export default function BottomBar({ screen, onGo }) {
  const current = tabFor(screen)
  return (
    <nav className="bottombar" aria-label="เมนูหลัก">
      {TABS.map((t) => (
        <button
          key={t.id}
          type="button"
          className="bottombar-tab"
          aria-current={current === t.id ? 'page' : undefined}
          onClick={() => onGo(t.id)}
        >
          <Icon name={t.icon} size={26} stroke={current === t.id ? 2.4 : 2} />
          <span>{t.label}</span>
        </button>
      ))}
    </nav>
  )
}
