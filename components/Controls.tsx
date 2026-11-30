'use client'

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5]

interface Props {
  onPrev: () => void
  onNext: () => void
  onReplay: () => void
  onRewind5: () => void
  loop: boolean
  onToggleLoop: () => void
  shadowMode: boolean
  onToggleShadow: () => void
  speed: number
  onSpeedChange: (s: number) => void
  currentIndex: number
  total: number
  canPrev: boolean
  canNext: boolean
}

export default function Controls({
  onPrev,
  onNext,
  onReplay,
  onRewind5,
  loop,
  onToggleLoop,
  shadowMode,
  onToggleShadow,
  speed,
  onSpeedChange,
  currentIndex,
  total,
  canPrev,
  canNext,
}: Props) {
  return (
    <div className="flex flex-col gap-3">
      {/* Main control row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* Prev */}
        <button
          onClick={onPrev}
          disabled={!canPrev}
          style={{
            background: 'var(--card)',
            border: '1px solid var(--border-strong)',
            borderRadius: '3px',
            boxShadow: canPrev ? '1px 2px 0 var(--shadow)' : 'none',
            color: 'var(--ink)',
            fontFamily: 'Georgia, serif',
            fontSize: '13px',
            fontWeight: 700,
            opacity: canPrev ? 1 : 0.35,
            cursor: canPrev ? 'pointer' : 'not-allowed',
          }}
          className="flex items-center gap-1.5 px-3.5 py-2 transition-all"
        >
          <span>←</span>
          <span>Prev</span>
        </button>

        {/* Centre: replay, -5s, counter, loop, shadow */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            onClick={onRewind5}
            title="Rewind 5 seconds"
            style={{
              padding: '5px 10px',
              borderRadius: '2px',
              background: 'var(--card)',
              color: 'var(--ink-secondary)',
              border: '1px solid var(--border-strong)',
              fontFamily: 'Georgia, serif',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
              transition: 'all .15s',
            }}
          >
            -5s
          </button>

          <button
            onClick={onReplay}
            title="Replay clip (S)"
            style={{
              padding: '5px 10px',
              borderRadius: '2px',
              background: 'var(--card)',
              color: 'var(--ink-secondary)',
              border: '1px solid var(--border-strong)',
              fontFamily: 'Georgia, serif',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
              transition: 'all .15s',
            }}
            className="flex items-center gap-1"
          >
            <span>↺</span>
            <span>Replay</span>
          </button>

          <span
            className="tabular-nums px-1"
            style={{
              fontFamily: 'Georgia, serif',
              fontSize: '13px',
              color: 'var(--ink-muted)',
            }}
          >
            <strong style={{ color: 'var(--ink)' }}>{currentIndex + 1}</strong>
            {' / '}
            {total}
          </span>

          <button
            onClick={onToggleLoop}
            title="Loop clip (L)"
            style={{
              padding: '5px 10px',
              borderRadius: '2px',
              background: loop ? 'var(--btn-bg)' : 'var(--card)',
              color: loop ? 'var(--btn-fg)' : 'var(--ink-secondary)',
              border: `1px solid ${loop ? 'var(--btn-bg)' : 'var(--border-strong)'}`,
              fontFamily: 'Georgia, serif',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
              transition: 'all .15s',
            }}
            className="flex items-center gap-1"
          >
            <span>↻</span>
            <span>Loop</span>
          </button>

          <button
            onClick={onToggleShadow}
            title="Pause 2.5s after clip to repeat aloud"
            style={{
              padding: '5px 10px',
              borderRadius: '2px',
              background: shadowMode ? 'var(--btn-bg)' : 'var(--card)',
              color: shadowMode ? 'var(--btn-fg)' : 'var(--ink-secondary)',
              border: `1px solid ${shadowMode ? 'var(--btn-bg)' : 'var(--border-strong)'}`,
              fontFamily: 'Georgia, serif',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
              transition: 'all .15s',
            }}
          >
            Shadow
          </button>
        </div>

        {/* Next */}
        <button
          onClick={onNext}
          disabled={!canNext}
          style={{
            background: 'var(--card)',
            border: '1px solid var(--border-strong)',
            borderRadius: '3px',
            boxShadow: canNext ? '1px 2px 0 var(--shadow)' : 'none',
            color: 'var(--ink)',
            fontFamily: 'Georgia, serif',
            fontSize: '13px',
            fontWeight: 700,
            opacity: canNext ? 1 : 0.35,
            cursor: canNext ? 'pointer' : 'not-allowed',
          }}
          className="flex items-center gap-1.5 px-3.5 py-2 transition-all"
        >
          <span>Next</span>
          <span>→</span>
        </button>
      </div>

      {/* Speed row */}
      <div className="flex items-center justify-center gap-1.5">
        <span
          style={{
            fontFamily: 'Georgia, serif',
            fontSize: '11px',
            fontStyle: 'italic',
            color: 'var(--ink-muted)',
            marginRight: '4px',
          }}
        >
          speed:
        </span>
        {SPEEDS.map((s) => {
          const active = speed === s
          return (
            <button
              key={s}
              onClick={() => onSpeedChange(s)}
              style={{
                padding: '4px 10px',
                borderRadius: '2px',
                background: active ? 'var(--btn-bg)' : 'transparent',
                color: active ? 'var(--btn-fg)' : 'var(--ink-muted)',
                border: `1px solid ${active ? 'var(--btn-bg)' : 'var(--border-strong)'}`,
                fontFamily: 'Georgia, serif',
                fontSize: '11px',
                fontWeight: active ? 700 : 400,
                cursor: 'pointer',
                transition: 'all .15s',
              }}
            >
              {s}×
            </button>
          )
        })}
      </div>
    </div>
  )
}
