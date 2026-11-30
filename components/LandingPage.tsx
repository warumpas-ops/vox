'use client'

import { useState, FormEvent } from 'react'
import { LANGUAGES } from '@/types'
import ThemeToggle from '@/components/ThemeToggle'

const EXAMPLES = [
  'entrepreneur',
  'serendipity',
  'perseverance',
  'ambiguous',
  'nevertheless',
]

interface Props {
  onSearch: (word: string, lang: string) => void
}

export default function LandingPage({ onSearch }: Props) {
  const [word, setWord] = useState('')
  const [lang, setLang] = useState('en')

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (word.trim()) onSearch(word.trim(), lang)
  }

  return (
    <div
      className="relative flex flex-col items-center justify-center min-h-screen p-6"
      style={{ background: 'var(--bg)' }}
    >
      <div style={{ position: 'fixed', top: '16px', right: '20px', zIndex: 20 }}>
        <ThemeToggle />
      </div>

      <div style={{ width: '100%', maxWidth: '500px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '24px' }}>

        {/* ── Dictionary card ── */}
        <form
          onSubmit={submit}
          style={{
            width: '100%',
            background: 'var(--card)',
            border: '1px solid var(--border)',
            borderRadius: '4px',
            padding: '28px 32px',
            boxShadow: '2px 3px 0 var(--shadow)',
          }}
        >
          {/* Word + pronunciation */}
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px', marginBottom: '4px' }}>
            <span style={{ fontSize: '30px', fontWeight: 800, color: 'var(--ink)', letterSpacing: '-1px', fontFamily: 'Georgia, serif' }}>
              vox
            </span>
            <span style={{ fontSize: '13px', color: 'var(--ink-muted)', fontFamily: 'Georgia, serif', fontStyle: 'italic' }}>
              /vɒks/
            </span>
            <span style={{ fontSize: '11px', color: 'var(--ink-faint)', fontFamily: 'Georgia, serif' }}>
              noun
            </span>
          </div>

          {/* Definition line */}
          <p style={{ fontSize: '12px', color: 'var(--ink-muted)', fontFamily: 'Georgia, serif', marginBottom: '22px', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '16px' }}>
            Latin: <em>voice</em> — Hear any word spoken in real YouTube videos.
          </p>

          {/* Search input */}
          <div style={{ display: 'flex', border: '1.5px solid var(--border-strong)', borderRadius: '3px', overflow: 'hidden', background: 'var(--bg)' }}>
            <input
              autoFocus
              type="text"
              value={word}
              onChange={e => setWord(e.target.value)}
              placeholder="Search a word or phrase…"
              style={{
                flex: 1,
                padding: '12px 16px',
                background: 'transparent',
                color: 'var(--ink)',
                fontSize: '15px',
                border: 'none',
                outline: 'none',
                fontFamily: 'Georgia, serif',
                fontStyle: 'italic',
              }}
            />
            <button
              type="submit"
              disabled={!word.trim()}
              style={{
                padding: '12px 22px',
                background: 'var(--btn-bg)',
                color: 'var(--btn-fg)',
                fontSize: '13px',
                fontWeight: 700,
                border: 'none',
                cursor: word.trim() ? 'pointer' : 'not-allowed',
                fontFamily: 'Georgia, serif',
                letterSpacing: '0.04em',
                opacity: word.trim() ? 1 : 0.4,
                transition: 'opacity .15s',
              }}
            >
              Search
            </button>
          </div>

          {/* Example words */}
          <div style={{ marginTop: '14px', display: 'flex', gap: '0', flexWrap: 'wrap', alignItems: 'center' }}>
            <span style={{ fontSize: '11px', color: 'var(--ink-faint)', fontFamily: 'Georgia, serif', fontStyle: 'italic', marginRight: '6px' }}>
              e.g.
            </span>
            {EXAMPLES.map((w, i) => (
              <span key={w}>
                <button
                  type="button"
                  onClick={() => { setWord(w); onSearch(w, lang) }}
                  style={{
                    fontSize: '13px',
                    color: 'var(--ink-muted)',
                    fontFamily: 'Georgia, serif',
                    fontStyle: 'italic',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    padding: '0 2px',
                    textDecoration: 'underline',
                    textDecorationStyle: 'dotted',
                    textUnderlineOffset: '3px',
                  }}
                  onMouseEnter={e => (e.currentTarget.style.color = 'var(--ink)')}
                  onMouseLeave={e => (e.currentTarget.style.color = 'var(--ink-muted)')}
                >
                  {w}
                </button>
                {i < EXAMPLES.length - 1 && (
                  <span style={{ color: 'var(--border-strong)', fontFamily: 'Georgia, serif', fontSize: '13px' }}>, </span>
                )}
              </span>
            ))}
          </div>
        </form>

        {/* ── Language selector ── */}
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', justifyContent: 'center' }}>
          {LANGUAGES.map(l => (
            <button
              key={l.code}
              type="button"
              onClick={() => setLang(l.code)}
              style={{
                padding: '5px 13px',
                borderRadius: '2px',
                background: lang === l.code ? 'var(--btn-bg)' : 'transparent',
                color: lang === l.code ? 'var(--btn-fg)' : 'var(--ink-muted)',
                fontSize: '11px',
                fontFamily: 'Georgia, serif',
                fontWeight: 700,
                letterSpacing: '0.08em',
                border: `1px solid ${lang === l.code ? 'var(--btn-bg)' : 'var(--border-strong)'}`,
                cursor: 'pointer',
                transition: 'all .15s',
              }}
            >
              {l.label}
            </button>
          ))}
        </div>

      </div>
    </div>
  )
}
