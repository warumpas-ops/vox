'use client'

import { useEffect, useState } from 'react'

export default function ThemeToggle() {
  const [dark, setDark] = useState(false)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark'
    setDark(isDark)
  }, [])

  const toggle = () => {
    const next = !dark
    setDark(next)
    if (next) {
      document.documentElement.setAttribute('data-theme', 'dark')
      localStorage.setItem('vox-theme', 'dark')
    } else {
      document.documentElement.removeAttribute('data-theme')
      localStorage.setItem('vox-theme', 'light')
    }
  }

  if (!mounted) {
    return (
      <div
        style={{
          width: '68px',
          height: '28px',
          border: '1px solid var(--border-strong)',
          borderRadius: '2px',
          opacity: 0,
        }}
      />
    )
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? 'Switch to day mode' : 'Switch to night mode'}
      style={{
        padding: '4px 10px',
        borderRadius: '2px',
        background: 'var(--card)',
        color: 'var(--ink-secondary)',
        border: '1px solid var(--border-strong)',
        fontFamily: 'Georgia, serif',
        fontSize: '11px',
        fontWeight: 700,
        letterSpacing: '0.04em',
        cursor: 'pointer',
        display: 'inline-flex',
        alignItems: 'center',
        gap: '5px',
        transition: 'all .15s',
        flexShrink: 0,
      }}
    >
      <span>{dark ? '☀' : '☾'}</span>
      <span>{dark ? 'Day' : 'Night'}</span>
    </button>
  )
}
