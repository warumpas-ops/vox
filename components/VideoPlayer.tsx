'use client'

import { useEffect, useRef, MutableRefObject } from 'react'

// Module-level YouTube IFrame API loader — safe to call from multiple mounts
const ytCallbacks: (() => void)[] = []
let ytScriptInserted = false

function loadYouTubeAPI(onReady: () => void) {
  if (typeof window === 'undefined') return

  if ((window as any).YT?.Player) {
    onReady()
    return
  }

  ytCallbacks.push(onReady)

  if (!ytScriptInserted) {
    ytScriptInserted = true
    const prev = (window as any).onYouTubeIframeAPIReady
    ;(window as any).onYouTubeIframeAPIReady = () => {
      prev?.()
      ytCallbacks.forEach((cb) => cb())
      ytCallbacks.length = 0
    }
    const s = document.createElement('script')
    s.src = 'https://www.youtube.com/iframe_api'
    s.async = true
    document.head.appendChild(s)
  }
}

export interface VideoPlayerHandle {
  replay: () => void
  rewind: (seconds: number) => void
  togglePlay: () => void
}

interface Props {
  videoId: string
  startSeconds: number
  endSeconds: number
  speed: number
  loop: boolean
  shadowMode: boolean
  onEnded: () => void
  actionsRef?: MutableRefObject<VideoPlayerHandle | null>
}

export default function VideoPlayer({
  videoId,
  startSeconds,
  endSeconds,
  speed,
  loop,
  shadowMode,
  onEnded,
  actionsRef,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const playerRef = useRef<any>(null)
  const loopRef = useRef(loop)
  const shadowRef = useRef(shadowMode)
  const startRef = useRef(startSeconds)
  const endRef = useRef(endSeconds)
  const onEndedRef = useRef(onEnded)
  const readyRef = useRef(false)
  const shadowTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const handledEndRef = useRef(false)

  loopRef.current = loop
  shadowRef.current = shadowMode
  startRef.current = startSeconds
  endRef.current = endSeconds
  onEndedRef.current = onEnded

  // Expose imperative actions
  useEffect(() => {
    if (!actionsRef) return
    actionsRef.current = {
      replay: () => {
        if (shadowTimerRef.current) {
          clearTimeout(shadowTimerRef.current)
          shadowTimerRef.current = null
        }
        handledEndRef.current = false
        if (!playerRef.current || !readyRef.current) return
        try {
          playerRef.current.seekTo(Math.floor(startRef.current), true)
          playerRef.current.playVideo()
        } catch {}
      },
      rewind: (seconds: number) => {
        if (shadowTimerRef.current) {
          clearTimeout(shadowTimerRef.current)
          shadowTimerRef.current = null
        }
        handledEndRef.current = false
        if (!playerRef.current || !readyRef.current) return
        try {
          const cur = playerRef.current.getCurrentTime() || 0
          playerRef.current.seekTo(Math.max(0, cur - seconds), true)
          playerRef.current.playVideo()
        } catch {}
      },
      togglePlay: () => {
        if (!playerRef.current || !readyRef.current) return
        try {
          const YT = (window as any).YT
          const state = playerRef.current.getPlayerState()
          if (state === YT?.PlayerState?.PLAYING) {
            playerRef.current.pauseVideo()
          } else {
            playerRef.current.playVideo()
          }
        } catch {}
      },
    }
    return () => {
      actionsRef.current = null
    }
  }, [actionsRef])

  useEffect(() => {
    if (!containerRef.current) return
    handledEndRef.current = false

    const initOrLoad = () => {
      const YT = (window as any).YT

      if (playerRef.current && readyRef.current) {
        playerRef.current.loadVideoById({
          videoId,
          startSeconds: Math.floor(startRef.current),
        })
        return
      }

      readyRef.current = false
      playerRef.current = new YT.Player(containerRef.current, {
        height: '100%',
        width: '100%',
        videoId,
        playerVars: {
          autoplay: 1,
          rel: 0,
          modestbranding: 1,
          iv_load_policy: 3,
          cc_load_policy: 0,
          enablejsapi: 1,
        },
        events: {
          onReady: (e: any) => {
            readyRef.current = true
            e.target.seekTo(Math.floor(startRef.current), true)
            e.target.setPlaybackRate(speed)
            e.target.playVideo()
          },
          onStateChange: (e: any) => {
            const YT = (window as any).YT
            if (e.data === YT?.PlayerState?.ENDED) {
              if (!loopRef.current) onEndedRef.current()
            }
          },
        },
      })
    }

    loadYouTubeAPI(initOrLoad)
  }, [videoId, startSeconds]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    return () => {
      if (shadowTimerRef.current) clearTimeout(shadowTimerRef.current)
      try {
        playerRef.current?.destroy()
      } catch {}
      playerRef.current = null
      readyRef.current = false
    }
  }, [])

  // Loop / Shadow / Auto-advance monitor
  useEffect(() => {
    const id = setInterval(() => {
      if (!playerRef.current || !readyRef.current || handledEndRef.current) return
      try {
        const YT = (window as any).YT
        const state = playerRef.current.getPlayerState()
        if (state !== YT?.PlayerState?.PLAYING) return

        const current = playerRef.current.getCurrentTime()
        if (current >= endRef.current) {
          if (loopRef.current) {
            playerRef.current.seekTo(startRef.current, true)
          } else if (shadowRef.current) {
            handledEndRef.current = true
            playerRef.current.pauseVideo()
            shadowTimerRef.current = setTimeout(() => {
              onEndedRef.current()
            }, 2500)
          } else {
            handledEndRef.current = true
            onEndedRef.current()
          }
        }
      } catch {}
    }, 250)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    if (readyRef.current) {
      try {
        playerRef.current?.setPlaybackRate(speed)
      } catch {}
    }
  }, [speed])

  return (
    <div
      className="relative w-full overflow-hidden bg-black"
      style={{
        aspectRatio: '16/9',
        borderRadius: '4px',
        border: '1px solid var(--border-strong)',
        boxShadow: '2px 3px 0 var(--shadow)',
      }}
    >
      <div ref={containerRef} className="w-full h-full" />
    </div>
  )
}
