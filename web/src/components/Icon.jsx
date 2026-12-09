// Simple line icons (24px grid, currentColor) so the UI does not depend on emoji fonts.
const PATHS = {
  shield: 'M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6l8-3z',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  x: 'M6 6l12 12M18 6L6 18',
  alert: 'M12 8v5M12 16.5v.5M10.3 3.9L2.5 17.5A2 2 0 004.2 20.5h15.6a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z',
  question: 'M9.2 9a3 3 0 115.6 1.5c-.8 1-2.8 1.8-2.8 3.5M12 17.5v.5M12 21a9 9 0 100-18 9 9 0 000 18z',
  image: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.5 9.5h.01',
  quiz: 'M12 21a9 9 0 100-18 9 9 0 000 18zM8 12l2.5 2.5L16 9',
  paste: 'M9 4h6v3H9zM7 5.5H5.5V21h13V5.5H17M8.5 12h7M8.5 16h5',
  speaker: 'M4 9.5h3.5L12 5.5v13l-4.5-4H4zM15.5 9a4 4 0 010 6M18 6.5a7.5 7.5 0 010 11',
  stop: 'M7 7h10v10H7z',
  share: 'M12 15V3.5M7.5 8L12 3.5 16.5 8M5 12.5V20h14v-7.5',
  phone: 'M6.6 3.5l3 3.5-1.9 2.3a12 12 0 006.9 6.9l2.3-1.9 3.6 3a2 2 0 01-.3 2.5l-1.2 1.2C15.5 23 1 8.5 3.1 5l1.2-1.2a2 2 0 012.3-.3z',
  arrow: 'M9 5l7 7-7 7',
  moon: 'M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z',
  sun: 'M12 16a4 4 0 100-8 4 4 0 000 8zM12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4',
  bulb: 'M9 18h6M10 21h4M12 3a6 6 0 00-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0012 3z',
  chevron: 'M6 9l6 6 6-6',
  message: 'M4 5h16v11H9l-5 4zM8 9.5h8M8 12.5h5',
  chart: 'M4 20h16M7 16v-4M12 16V7M17 16v-7',
  fire: 'M12 21c3.6 0 6-2.4 6-5.8 0-3.7-3-5.8-3.6-9.7-2 1.3-3.3 3.4-3.4 5.6-1-.7-1.5-1.8-1.6-3C7.6 9.8 6 12.2 6 15.2 6 18.6 8.4 21 12 21z',
  zoom: 'M10.5 17a6.5 6.5 0 100-13 6.5 6.5 0 000 13zM20 20l-4.8-4.8M10.5 8v5M8 10.5h5',
  book: 'M4 5.5A2.5 2.5 0 016.5 3H20v15H6.5A2.5 2.5 0 004 20.5zM4 20.5A2.5 2.5 0 006.5 23H20',
}

export default function Icon({ name, size = 24, stroke = 2, className = '' }) {
  return (
    <svg
      className={`icon ${className}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={PATHS[name]} />
    </svg>
  )
}
