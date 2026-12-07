const STEPS = ['ตรวจหาสัญญาณกลโกงในข้อความ', 'AI ช่วยอ่าน และค้นฐานข้อมูลข่าวปลอม', 'สรุปผลให้อ่านง่าย']

export default function CheckingScreen({ step }) {
  return (
    <div className="stack checking" role="status" aria-live="polite">
      <div className="spinner" aria-hidden />
      <h1>กำลังตรวจสอบ รอสักครู่</h1>
      <ol className="steps">
        {STEPS.map((label, i) => {
          const state = step > i + 1 ? 'done' : step === i + 1 ? 'active' : 'todo'
          return (
            <li key={label} className={state}>
              <span className="dot" aria-hidden>
                {state === 'done' ? '✓' : i + 1}
              </span>
              {label}
            </li>
          )
        })}
      </ol>
    </div>
  )
}
