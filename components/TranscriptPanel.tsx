'use client'

import { useState, useEffect } from 'react'
import type { Clip } from '@/types'

interface DefInfo {
  word: string
  phonetic?: string
  partOfSpeech?: string
  definition?: string
}

function escapeRegex(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function formatTime(secs: number): string {
  const m = Math.floor(secs / 60)
  const s = Math.floor(secs % 60)
  return `${m}:${s.toString().padStart(2, '0')}`
}

function ClickableWords({
  text,
  highlightWord,
  onPickWord,
}: {
  text: string
  highlightWord?: string
  onPickWord: (w: string) => void
}) {
  if (!text) return null

  // If highlightWord is provided, split around it first so multi-word phrases stay highlighted
  if (highlightWord) {
    const hlRegex = new RegExp(`(${escapeRegex(highlightWord)})`, 'gi')
    const chunks = text.split(hlRegex)
    return (
      <>
        {chunks.map((chunk, idx) => {
          hlRegex.lastIndex = 0
          if (hlRegex.test(chunk)) {
            return (
              <mark key={idx} className="word-highlight">
                {chunk}
              </mark>
            )
          }
          return (
            <ClickableWords key={idx} text={chunk} onPickWord={onPickWord} />
          )
        })}
      </>
    )
  }

  // Split into whitespace/punctuation vs words
  const tokens = text.split(/(\s+)/)
  return (
    <>
      {tokens.map((tok, i) => {
        if (/^\s+$/.test(tok) || !tok) return <span key={i}>{tok}</span>
        const clean = tok.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '')
        if (!clean) return <span key={i}>{tok}</span>
        return (
          <span
            key={i}
            onClick={() => onPickWord(clean)}
            className="cursor-pointer hover:underline decoration-dotted underline-offset-4"
          >
            {tok}
          </span>
        )
      })}
    </>
  )
}

interface Props {
  clip: Clip
  lang: string
  onWordSearch: (word: string) => void
}

export default function TranscriptPanel({ clip, lang, onWordSearch }: Props) {
  const [copied, setCopied] = useState(false)
  const [pickedWord, setPickedWord] = useState<string | null>(null)
  const [def, setDef] = useState<DefInfo | null>(null)
  const [defLoading, setDefLoading] = useState(false)

  const ytLink = `https://www.youtube.com/watch?v=${clip.videoId}&t=${Math.floor(clip.wordTime)}s`

  // Clear picked word when switching clips
  useEffect(() => {
    setPickedWord(null)
    setDef(null)
  }, [clip.videoId, clip.wordTime])

  const handlePickWord = async (w: string) => {
    setPickedWord(w)
    setDef(null)
    if (lang !== 'en') return
    setDefLoading(true)
    try {
      const res = await fetch(`/api/define?word=${encodeURIComponent(w)}&lang=${lang}`)
      const data = await res.json()
      setDef(data.result ?? null)
    } catch {
      setDef(null)
    } finally {
      setDefLoading(false)
    }
  }

  const handleCopy = () => {
    navigator.clipboard
      .writeText(ytLink)
      .then(() => {
        setCopied(true)
        setTimeout(() => setCopied(false), 1500)
      })
      .catch(() => {})
  }

  return (
    <div
      style={{
        background: 'var(--card)',
        border: '1px solid var(--border)',
        borderRadius: '4px',
        boxShadow: '2px 3px 0 var(--shadow)',
        overflow: 'hidden',
      }}
    >
      {/* Transcript */}
      <div className="px-6 py-5">
        <p
          style={{
            fontFamily: 'Georgia, serif',
            fontSize: '17px',
            lineHeight: '1.8',
            color: 'var(--ink-muted)',
          }}
        >
          {clip.contextBefore && (
            <>
              <ClickableWords text={clip.contextBefore} onPickWord={handlePickWord} />{' '}
            </>
          )}
          <span style={{ color: 'var(--ink)' }}>
            <ClickableWords
              text={clip.matchedSegment}
              highlightWord={clip.word}
              onPickWord={handlePickWord}
            />
          </span>
          {clip.contextAfter && (
            <>
              {' '}
              <ClickableWords text={clip.contextAfter} onPickWord={handlePickWord} />
            </>
          )}
        </p>

        {/* Inline word lookup bar */}
        {pickedWord && (
          <div
            className="mt-4 flex flex-wrap items-center justify-between gap-3 px-4 py-2.5"
            style={{
              background: 'var(--bg)',
              border: '1px solid var(--border)',
              borderRadius: '3px',
            }}
          >
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline gap-2">
                <strong
                  style={{
                    fontFamily: 'Georgia, serif',
                    fontSize: '14px',
                    color: 'var(--ink)',
                  }}
                >
                  {pickedWord}
                </strong>
                {def?.phonetic && (
                  <span
                    style={{
                      fontFamily: 'Georgia, serif',
                      fontSize: '12px',
                      fontStyle: 'italic',
                      color: 'var(--ink-muted)',
                    }}
                  >
                    {def.phonetic}
                  </span>
                )}
                {def?.partOfSpeech && (
                  <span
                    style={{
                      fontFamily: 'Georgia, serif',
                      fontSize: '11px',
                      color: 'var(--ink-faint)',
                    }}
                  >
                    {def.partOfSpeech}
                  </span>
                )}
              </div>
              {defLoading && (
                <p
                  style={{
                    fontFamily: 'Georgia, serif',
                    fontSize: '12px',
                    fontStyle: 'italic',
                    color: 'var(--ink-muted)',
                  }}
                >
                  Looking up…
                </p>
              )}
              {!defLoading && def?.definition && (
                <p
                  className="mt-0.5 truncate"
                  style={{
                    fontFamily: 'Georgia, serif',
                    fontSize: '12px',
                    color: 'var(--ink-secondary)',
                  }}
                >
                  {def.definition}
                </p>
              )}
            </div>

            <div className="flex items-center gap-2 flex-shrink-0">
              <button
                onClick={() => onWordSearch(pickedWord)}
                style={{
                  padding: '5px 10px',
                  background: 'var(--btn-bg)',
                  color: 'var(--btn-fg)',
                  fontFamily: 'Georgia, serif',
                  fontSize: '11px',
                  fontWeight: 700,
                  borderRadius: '2px',
                  border: 'none',
                  cursor: 'pointer',
                }}
              >
                Hear "{pickedWord}" →
              </button>
              <button
                onClick={() => setPickedWord(null)}
                aria-label="Close"
                style={{
                  padding: '2px 6px',
                  color: 'var(--ink-muted)',
                  fontSize: '14px',
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                }}
              >
                ×
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <div
        className="flex items-center justify-between gap-3 px-6 py-3"
        style={{
          background: 'var(--card-footer)',
          borderTop: '1px solid var(--border-subtle)',
        }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <a
            href={ytLink}
            target="_blank"
            rel="noopener noreferrer"
            className="truncate hover:underline"
            style={{
              fontFamily: 'Georgia, serif',
              fontSize: '13px',
              fontWeight: 700,
              color: 'var(--ink)',
            }}
          >
            {clip.videoTitle}
          </a>
          <span style={{ color: 'var(--border-strong)' }} className="flex-shrink-0">
            ·
          </span>
          <span
            className="flex-shrink-0 truncate max-w-[140px]"
            style={{
              fontFamily: 'Georgia, serif',
              fontSize: '12px',
              fontStyle: 'italic',
              color: 'var(--ink-muted)',
            }}
          >
            {clip.channelName}
          </span>
          <span style={{ color: 'var(--border-strong)' }} className="flex-shrink-0">
            ·
          </span>
          <span
            className="flex-shrink-0"
            style={{
              fontFamily: 'monospace',
              fontSize: '12px',
              color: 'var(--ink-secondary)',
            }}
          >
            {formatTime(clip.wordTime)}
          </span>
        </div>

        <button
          onClick={handleCopy}
          title="Copy link to this moment"
          className="flex-shrink-0 px-2 py-1 transition-colors"
          style={{
            fontFamily: 'Georgia, serif',
            fontSize: '11px',
            color: copied ? 'var(--ink)' : 'var(--ink-muted)',
            border: '1px solid var(--border)',
            borderRadius: '2px',
            background: 'var(--card)',
          }}
        >
          {copied ? 'Copied' : 'Copy link'}
        </button>
      </div>
    </div>
  )
}
