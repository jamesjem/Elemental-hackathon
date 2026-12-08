import Icon from './Icon.jsx'

export default function TopBar({ big, onToggleSize, dark, onToggleTheme, onHome }) {
  return (
    <header className="topbar">
      <button className="brand" onClick={onHome} aria-label="กลับหน้าแรก">
        <img src="./icon.svg" alt="" width="34" height="34" />
        <strong>เช็กก่อนส่ง</strong>
      </button>
      <div className="top-actions">
        <button
          className="top-btn"
          onClick={onToggleTheme}
          aria-pressed={dark}
          aria-label={dark ? 'โหมดสว่าง' : 'โหมดมืด'}
        >
          <Icon name={dark ? 'sun' : 'moon'} size={22} />
        </button>
        <button
          className={`top-btn ${big ? 'on' : ''}`}
          onClick={onToggleSize}
          aria-pressed={big}
          aria-label={big ? 'ตัวหนังสือขนาดปกติ' : 'ขยายตัวหนังสือ'}
        >
          {big ? 'ตัวปกติ' : 'ก+ ตัวใหญ่'}
        </button>
      </div>
    </header>
  )
}
