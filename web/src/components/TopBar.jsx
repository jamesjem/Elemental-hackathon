export default function TopBar({ big, onToggleSize, onHome }) {
  return (
    <header className="topbar">
      <button className="brand" onClick={onHome} aria-label="กลับหน้าแรก">
        <img src="./icon.svg" alt="" width="36" height="36" />
        <span>
          <strong>เช็กก่อนส่ง</strong>
          <small>ตรวจข่าวปลอมและกลโกง</small>
        </span>
      </button>
      <button
        className={`size-toggle ${big ? 'on' : ''}`}
        onClick={onToggleSize}
        aria-pressed={big}
        aria-label={big ? 'ตัวหนังสือขนาดปกติ' : 'ขยายตัวหนังสือ'}
      >
        ก<span>+</span>
      </button>
    </header>
  )
}
