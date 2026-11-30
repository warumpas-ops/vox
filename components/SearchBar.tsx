'use client'

import { useState, useRef, FormEvent, useEffect } from 'react'
import { LANGUAGES } from '@/types'

interface Props {
  onSearch: (word: string, lang: string) => void
  isLoading?: boolean
  compact?: boolean
  defaultWord?: string
  defaultLang?: string
}

export default function SearchBar({
  onSearch,
  isLoading = false,
  compact = false,
  defaultWord = '',
  defaultLang = 'en',
}: Props) {
  const [word, setWord] = useState(defaultWord)
  const [lang, setLang] = useState(defaultLang)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (compact) setWord(defaultWord)
  }, [defaultWord, compact])

  useEffect(() => {
    if (compact) setLang(defaultLang)
  }, [defaultLang, compact])

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (word.trim()) onSearch(word.trim(), lang)
  }

  if (compact) {
    return (
      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <div
          className="flex flex-1 overflow-hidden"
          style={{
            border: '1.5px solid var(--border-strong)',
            borderRadius: '3px',
            background: 'var(--bg)',
          }}
        >
          <input
            ref={inputRef}
            value={word}
            onChange={(e) => setWord(e.target.value)}
            placeholder="Search a word…"
            style={{
              flex: 1,
              padding: '7px 12px',
              background: 'transparent',
              color: 'var(--ink)',
              fontSize: '14px',
              border: 'none',
              outline: 'none',
              fontFamily: 'Georgia, serif',
              fontStyle: 'italic',
            }}
          />
          <select
            value={lang}
            onChange={(e) => setLang(e.target.value)}
            style={{
              padding: '7px 8px',
              background: 'var(--bg)',
              color: 'var(--ink-secondary)',
              fontSize: '11px',
              fontFamily: 'Georgia, serif',
              fontWeight: 700,
              letterSpacing: '0.06em',
              border: 'none',
              borderLeft: '1px solid var(--border)',
              outline: 'none',
              cursor: 'pointer',
            }}
          >
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.label}
              </option>
            ))}
          </select>
        </div>

        <button
          type="submit"
          disabled={isLoading || !word.trim()}
          style={{
            padding: '8px 16px',
            background: 'var(--btn-bg)',
            color: 'var(--btn-fg)',
            fontSize: '12px',
            fontWeight: 700,
            borderRadius: '3px',
            border: 'none',
            cursor: isLoading || !word.trim() ? 'not-allowed' : 'pointer',
            fontFamily: 'Georgia, serif',
            letterSpacing: '0.04em',
            opacity: isLoading || !word.trim() ? 0.45 : 1,
            transition: 'opacity .15s',
          }}
        >
          {isLoading ? '…' : 'Search'}
        </button>
      </form>
    )
  }

  return null
}
