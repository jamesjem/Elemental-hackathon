import { useEffect, useState } from 'react'
import TopBar from './components/TopBar.jsx'
import HomeScreen from './components/HomeScreen.jsx'
import CheckingScreen from './components/CheckingScreen.jsx'
import PickScreen from './components/PickScreen.jsx'
import ResultScreen from './components/ResultScreen.jsx'
import MediaScreen from './components/MediaScreen.jsx'
import QuizScreen from './components/QuizScreen.jsx'
import LearnScreen from './components/LearnScreen.jsx'
import FamilyScreen from './components/FamilyScreen.jsx'
import BottomBar from './components/BottomBar.jsx'
import { highlight } from './lib/rules.js'
import { checkMessage, firedIds } from './lib/check.js'
import { decide } from './lib/verdict.js'
import { analyzeOnline, searchIndexOnline, sendVisit } from './lib/aiClient.js'
import { initLiff, sharedInput } from './lib/share.js'

const MIN_CHECK_MS = 1200 // let the 3-step checklist be seen; reassures older users

export default function App() {
  const [screen, setScreen] = useState('home')
  const [text, setText] = useState('')
  const [step, setStep] = useState(0)
  const [rules, setRules] = useState(null)
  const [ai, setAi] = useState(null)
  const [search, setSearch] = useState({ matches: [], failed: 0 })
  const [result, setResult] = useState(null)
  const [quizMode, setQuizMode] = useState('mix')
  const [familyToken, setFamilyToken] = useState('')
  const [big, setBig] = useState(() => localStorage.getItem('bigText') === '1')
  // Follow the phone's setting until the person picks one.
  const [dark, setDark] = useState(() => {
    const saved = localStorage.getItem('theme')
    return saved ? saved === 'dark' : window.matchMedia?.('(prefers-color-scheme: dark)').matches
  })

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#0b1220' : '#13294B')
  }, [dark])

  function toggleTheme() {
    setDark((d) => {
      localStorage.setItem('theme', d ? 'light' : 'dark')
      return !d
    })
  }

  useEffect(() => {
    document.documentElement.dataset.size = big ? 'big' : 'normal'
    localStorage.setItem('bigText', big ? '1' : '0')
  }, [big])

  useEffect(() => {
    initLiff()
    const q = new URLSearchParams(window.location.search)
    if (q.get('tab') === 'media') setScreen('media')
    if (q.get('tab') === 'quiz') setScreen('quiz')
    if (q.get('tab') === 'learn') setScreen('learn')
    if (q.get('tab') === 'quiz' && ['mix', 'text', 'media'].includes(q.get('mode'))) setQuizMode(q.get('mode'))
    // Family stats page: deep link only, sent by the family LINE bot (?tab=family&t=<token>).
    if (q.get('tab') === 'family') {
      setFamilyToken(q.get('t') || '')
      setScreen('family')
    }
    // Shared into the app from another app (PWA share target): check it right away.
    const shared = sharedInput(q)
    sendVisit(shared ? 'shared' : ['learn', 'media', 'quiz', 'family'].includes(q.get('tab')) ? q.get('tab') : 'check')
    if (shared) {
      setText(shared)
      runCheck(shared)
    }
  }, [])

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [screen])

  async function runCheck(input = text.trim()) {
    if (!input) return
    setScreen('checking')
    setStep(1)
    const started = Date.now()
    const stepTimer = setTimeout(() => setStep(2), 300)
    const { rules: r, search: s, ai: a } = await checkMessage(input, { analyze: analyzeOnline, searchIndex: searchIndexOnline })
    clearTimeout(stepTimer)
    setRules(r)
    setAi(a)
    setStep(3)
    setSearch(s)
    await new Promise((ok) => setTimeout(ok, Math.max(0, MIN_CHECK_MS - (Date.now() - started))))

    if (!r.strong.length && s.matches.length) {
      setScreen('pick')
    } else {
      setResult(withParts(decide(r, null, a), input, r))
      setScreen('result')
    }
  }

  // Attach the user's text split into highlighted / plain pieces.
  function withParts(v, input, r) {
    return { ...v, parts: highlight(input, firedIds(r)) }
  }

  function confirmMatch(match) {
    const v = withParts(decide(rules, match, ai), text.trim(), rules)
    setResult(match && v.basis === 'source' ? { ...v, source: match } : v)
    setScreen('result')
  }

  function reset() {
    setText('')
    setResult(null)
    setSearch({ matches: [], failed: 0 })
    setScreen('home')
  }

  // Bottom bar: "ตรวจข้อความ" starts a fresh check; the others just switch screen.
  function go(tab) {
    if (tab === 'home') reset()
    else {
      if (tab === 'quiz' && screen !== 'quiz') setQuizMode('mix')
      setScreen(tab)
    }
  }

  function openQuiz(mode = 'mix') {
    setQuizMode(mode)
    setScreen('quiz')
  }

  return (
    <div className={`app${screen !== 'checking' ? ' has-bottombar' : ''}`}>
      <TopBar
        big={big}
        onToggleSize={() => setBig((b) => !b)}
        dark={dark}
        onToggleTheme={toggleTheme}
        onHome={reset}
      />
      <main className="main">
        {screen === 'home' && (
          <HomeScreen text={text} onText={setText} onCheck={runCheck} />
        )}
        {screen === 'checking' && <CheckingScreen step={step} />}
        {screen === 'pick' && (
          <PickScreen matches={search.matches} onPick={confirmMatch} onNone={() => confirmMatch(null)} />
        )}
        {screen === 'result' && result && (
          <ResultScreen result={result} sourcesFailed={search.failed} onAgain={reset} />
        )}
        {screen === 'media' && <MediaScreen onBack={reset} />}
        {screen === 'quiz' && <QuizScreen key={quizMode} initialMode={quizMode} onBack={reset} />}
        {screen === 'learn' && <LearnScreen onBack={reset} onQuiz={openQuiz} />}
        {screen === 'family' && <FamilyScreen token={familyToken} onHome={reset} />}
      </main>
      {/* Hidden while checking: leaving mid-check would be overwritten by the result. */}
      {screen !== 'checking' && <BottomBar screen={screen} onGo={go} />}
    </div>
  )
}
