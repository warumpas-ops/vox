'use client'

import { useState, useCallback, useEffect, useRef } from 'react'
import dynamic from 'next/dynamic'
import type { Clip } from '@/types'
import type { VideoPlayerHandle } from '@/components/VideoPlayer'
import SearchBar from '@/components/SearchBar'
import TranscriptPanel from '@/components/TranscriptPanel'
import Controls from '@/components/Controls'
import LandingPage from '@/components/LandingPage'
import ThemeToggle from '@/components/ThemeToggle'

const VideoPlayer = dynamic(() => import('@/components/VideoPlayer'), {
  ssr: false,
  loading: () => (
    <div
      className="w-full animate-pulse"
      style={{
        aspectRatio: '16/9',
        background: 'var(--border)',
        borderRadius: '4px',
        border: '1px solid var(--border-strong)',
      }}
    />
  ),
})

interface DefInfo {
  word: string
  phonetic?: string
  partOfSpeech?: string
  definition?: string
}

type AppState = 'landing' | 'loading' | 'results' | 'error' | 'empty'

export default function Home() {
  const [appState, setAppState] = useState<AppState>('landing')
  const [clips, setClips] = useState<Clip[]>([])
  const [isStreaming, setIsStreaming] = useState(false)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [speed, setSpeed] = useState(1)
  const [loop, setLoop] = useState(false)
  const [shadowMode, setShadowMode] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [lastQuery, setLastQuery] = useState({ word: '', lang: 'en' })
  const [definition, setDefinition] = useState<DefInfo | null>(null)

  const playerActionsRef = useRef<VideoPlayerHandle | null>(null)
  const abortRef = useRef<AbortController | null>(null)

  const currentClip = clips[currentIndex] ?? null

  const search = useCallback(async (word: string, lang: string) => {
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller

    setLastQuery({ word, lang })
    setAppState('loading')
    setCurrentIndex(0)
    setClips([])
    setIsStreaming(true)
    setDefinition(null)

    // Fetch dictionary/IPA in parallel for English
    if (lang === 'en') {
      const cleanWord = word.replace(/^["']|["']$/g, '').trim()
      if (!cleanWord.includes(' ')) {
        fetch(`/api/define?word=${encodeURIComponent(cleanWord)}&lang=en`, {
          signal: controller.signal,
        })
          .then((r) => r.json())
          .then((d) => {
            if (!controller.signal.aborted && d.result) {
              setDefinition(d.result)
            }
          })
          .catch(() => {})
      }
    }

    try {
      const res = await fetch(
        `/api/search?word=${encodeURIComponent(word)}&lang=${encodeURIComponent(lang)}&stream=1`,
        { signal: controller.signal }
      )

      if (!res.ok || !res.body) {
        setErrorMsg('Search failed — please try again.')
        setAppState('error')
        setIsStreaming(false)
        return
      }

      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      let totalReceived = 0
      let hadError = false

      while (true) {
        const { value, done } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() ?? ''

        for (const line of lines) {
          if (!line.trim()) continue
          try {
            const msg = JSON.parse(line)
            if (msg.type === 'batch' && Array.isArray(msg.clips) && msg.clips.length > 0) {
              totalReceived += msg.clips.length
              setClips((prev) => [...prev, ...msg.clips])
              setAppState('results')
            } else if (msg.type === 'error') {
              hadError = true
              setErrorMsg(msg.error || 'Search failed')
              if (totalReceived === 0) setAppState('error')
            }
          } catch {}
        }
      }

      if (!controller.signal.aborted && totalReceived === 0 && !hadError) {
        setAppState('empty')
      }
    } catch (err: any) {
      if (err?.name !== 'AbortError') {
        setErrorMsg('Could not connect. Please try again.')
        setAppState('error')
      }
    } finally {
      if (!controller.signal.aborted) {
        setIsStreaming(false)
      }
    }
  }, [])

  const goNext = useCallback(() => {
    setCurrentIndex((i) => Math.min(i + 1, clips.length - 1))
  }, [clips.length])

  const goPrev = useCallback(() => {
    setCurrentIndex((i) => Math.max(i - 1, 0))
  }, [])

  const handleReplay = useCallback(() => {
    playerActionsRef.current?.replay()
  }, [])

  const handleRewind5 = useCallback(() => {
    playerActionsRef.current?.rewind(5)
  }, [])

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return
      if (appState !== 'results') return

      switch (e.key) {
        case 'ArrowRight':
        case 'k':
          goNext()
          break
        case 'ArrowLeft':
        case 'j':
          goPrev()
          break
        case ' ':
          e.preventDefault()
          playerActionsRef.current?.togglePlay()
          break
        case 's':
        case 'S':
          handleReplay()
          break
        case 'l':
        case 'L':
          setLoop((v) => !v)
          break
        case '1':
          setSpeed(0.5)
          break
        case '2':
          setSpeed(0.75)
          break
        case '3':
          setSpeed(1)
          break
        case '4':
          setSpeed(1.25)
          break
        case '5':
          setSpeed(1.5)
          break
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [appState, goNext, goPrev, handleReplay])

  // ─── Landing ───────────────────────────────────────────────
  if (appState === 'landing') {
    return <LandingPage onSearch={search} />
  }

  // ─── Loading ───────────────────────────────────────────────
  if (appState === 'loading') {
    return (
      <div
        className="flex flex-col items-center justify-center min-h-screen p-6 gap-8"
        style={{ background: 'var(--bg)' }}
      >
        <div style={{ position: 'fixed', top: '16px', right: '20px', zIndex: 20 }}>
          <ThemeToggle />
        </div>
        <div
          style={{
            background: 'var(--card)',
            border: '1px solid var(--border)',
            borderRadius: '4px',
            padding: '36px 40px',
            boxShadow: '2px 3px 0 var(--shadow)',
            textAlign: 'center',
            maxWidth: '380px',
            width: '100%',
          }}
        >
          <div style={{ fontSize: '28px', marginBottom: '12px' }}>📖</div>
          <p
            style={{
              fontFamily: 'Georgia, serif',
              fontSize: '18px',
              fontWeight: 700,
              color: 'var(--ink)',
              marginBottom: '8px',
            }}
          >
            Searching…
          </p>
          <p
            style={{
              fontFamily: 'Georgia, serif',
              fontSize: '13px',
              fontStyle: 'italic',
              color: 'var(--ink-muted)',
              lineHeight: '1.6',
            }}
          >
            Scanning YouTube transcripts for{' '}
            <strong style={{ color: 'var(--ink)' }}>"{lastQuery.word}"</strong>.
          </p>
        </div>
      </div>
    )
  }

  // ─── Error / Empty ─────────────────────────────────────────
  if (appState === 'error' || appState === 'empty') {
    return (
      <div
        className="flex flex-col items-center justify-center min-h-screen p-6 gap-8"
        style={{ background: 'var(--bg)' }}
      >
        <div style={{ position: 'fixed', top: '16px', right: '20px', zIndex: 20 }}>
          <ThemeToggle />
        </div>
        <div className="w-full max-w-xl">
          <SearchBar onSearch={search} compact defaultWord={lastQuery.word} defaultLang={lastQuery.lang} />
        </div>
        <div
          style={{
            background: 'var(--card)',
            border: '1px solid var(--border)',
            borderRadius: '4px',
            padding: '32px 36px',
            boxShadow: '2px 3px 0 var(--shadow)',
            textAlign: 'center',
            maxWidth: '400px',
            width: '100%',
          }}
        >
          <p
            style={{
              fontFamily: 'Georgia, serif',
              fontSize: '18px',
              fontWeight: 700,
              color: 'var(--ink)',
              marginBottom: '8px',
            }}
          >
            {appState === 'empty'
              ? `No clips found for "${lastQuery.word}"`
              : errorMsg || 'Something went wrong'}
          </p>
          <p
            style={{
              fontFamily: 'Georgia, serif',
              fontSize: '13px',
              fontStyle: 'italic',
              color: 'var(--ink-muted)',
              marginBottom: '20px',
            }}
          >
            {appState === 'empty'
              ? 'Try a more common word, or switch to a different language.'
              : 'Check your connection and try again.'}
          </p>
          <button
            onClick={() => setAppState('landing')}
            style={{
              padding: '9px 18px',
              background: 'var(--btn-bg)',
              color: 'var(--btn-fg)',
              fontSize: '12px',
              fontWeight: 700,
              borderRadius: '3px',
              border: 'none',
              cursor: 'pointer',
              fontFamily: 'Georgia, serif',
            }}
          >
            ← Back to search
          </button>
        </div>
      </div>
    )
  }

  // ─── Results ───────────────────────────────────────────────
  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'var(--bg)' }}>
      {/* Sticky header */}
      <header
        className="sticky top-0 z-30"
        style={{
          background: 'var(--header-bg)',
          backdropFilter: 'blur(8px)',
          borderBottom: '1px solid var(--border)',
        }}
      >
        <div className="max-w-3xl mx-auto px-4 py-2.5 flex items-center gap-3">
          <button
            onClick={() => setAppState('landing')}
            className="flex-shrink-0 hover:opacity-70 transition-opacity"
            style={{
              fontFamily: 'Georgia, serif',
              fontWeight: 800,
              fontSize: '22px',
              letterSpacing: '-1px',
              color: 'var(--ink)',
            }}
          >
            vox
          </button>
          <div className="flex-1">
            <SearchBar
              onSearch={search}
              compact
              isLoading={isStreaming}
              defaultWord={lastQuery.word}
              defaultLang={lastQuery.lang}
            />
          </div>
          <span
            className="hidden sm:block flex-shrink-0 tabular-nums"
            style={{
              fontFamily: 'Georgia, serif',
              fontSize: '12px',
              fontStyle: 'italic',
              color: 'var(--ink-muted)',
            }}
          >
            {clips.length}{isStreaming ? '+' : ''} clips
          </span>
          <ThemeToggle />
        </div>
      </header>

      {/* Main */}
      <main className="flex-1 max-w-3xl mx-auto w-full px-4 py-6 space-y-4">
        {/* Compact dictionary + IPA strip */}
        {definition && (
          <div
            className="px-4 py-2.5 flex flex-wrap items-baseline gap-x-2.5 gap-y-1"
            style={{
              background: 'var(--card)',
              border: '1px solid var(--border)',
              borderRadius: '4px',
            }}
          >
            <span
              style={{
                fontFamily: 'Georgia, serif',
                fontWeight: 800,
                fontSize: '15px',
                color: 'var(--ink)',
              }}
            >
              {definition.word}
            </span>
            {definition.phonetic && (
              <span
                style={{
                  fontFamily: 'Georgia, serif',
                  fontSize: '13px',
                  fontStyle: 'italic',
                  color: 'var(--ink-muted)',
                }}
              >
                {definition.phonetic}
              </span>
            )}
            {definition.partOfSpeech && (
              <span
                style={{
                  fontFamily: 'Georgia, serif',
                  fontSize: '11px',
                  color: 'var(--ink-faint)',
                }}
              >
                {definition.partOfSpeech}
              </span>
            )}
            {definition.definition && (
              <span
                className="truncate max-w-full"
                style={{
                  fontFamily: 'Georgia, serif',
                  fontSize: '12px',
                  color: 'var(--ink-secondary)',
                }}
              >
                — {definition.definition}
              </span>
            )}
          </div>
        )}

        {currentClip && (
          <>
            <VideoPlayer
              key={`${currentClip.videoId}-${currentClip.wordTime}`}
              videoId={currentClip.videoId}
              startSeconds={currentClip.startTime}
              endSeconds={currentClip.endTime}
              speed={speed}
              loop={loop}
              shadowMode={shadowMode}
              onEnded={goNext}
              actionsRef={playerActionsRef}
            />

            <TranscriptPanel
              clip={currentClip}
              lang={lastQuery.lang}
              onWordSearch={(w) => search(w, lastQuery.lang)}
            />

            <Controls
              onPrev={goPrev}
              onNext={goNext}
              onReplay={handleReplay}
              onRewind5={handleRewind5}
              loop={loop}
              onToggleLoop={() => setLoop((v) => !v)}
              shadowMode={shadowMode}
              onToggleShadow={() => setShadowMode((v) => !v)}
              speed={speed}
              onSpeedChange={setSpeed}
              currentIndex={currentIndex}
              total={clips.length}
              canPrev={currentIndex > 0}
              canNext={currentIndex < clips.length - 1}
            />
          </>
        )}
      </main>

      {/* Keyboard shortcut hint */}
      <footer className="py-4 text-center">
        <p
          style={{
            fontFamily: 'Georgia, serif',
            fontSize: '11px',
            fontStyle: 'italic',
            color: 'var(--ink-faint)',
          }}
        >
          <kbd style={{ fontFamily: 'monospace', fontStyle: 'normal' }}>← →</kbd> navigate &nbsp;·&nbsp;
          <kbd style={{ fontFamily: 'monospace', fontStyle: 'normal' }}>Space</kbd> play/pause &nbsp;·&nbsp;
          <kbd style={{ fontFamily: 'monospace', fontStyle: 'normal' }}>S</kbd> replay &nbsp;·&nbsp;
          <kbd style={{ fontFamily: 'monospace', fontStyle: 'normal' }}>L</kbd> loop &nbsp;·&nbsp;
          <kbd style={{ fontFamily: 'monospace', fontStyle: 'normal' }}>1–5</kbd> speed
        </p>
      </footer>
    </div>
  )
}
