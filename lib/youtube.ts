import { YoutubeTranscript } from 'youtube-transcript'
import yts from 'yt-search'
import type { Clip } from '@/types'

const searchCache = new Map<string, { clips: Clip[]; ts: number }>()
const CACHE_TTL_MS = 10 * 60 * 1000 // 10 minutes

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export function buildWordRegex(rawQuery: string): RegExp {
  const cleaned = rawQuery.replace(/^["']|["']$/g, '').trim()
  const escaped = escapeRegex(cleaned)
  // Use Unicode-aware boundaries for Latin/alphabetic words; fallback to substring for CJK
  const isCjk = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff]/.test(cleaned)
  if (isCjk) {
    return new RegExp(escaped, 'gi')
  }
  return new RegExp(`(?<![\\p{L}\\p{N}_])${escaped}(?![\\p{L}\\p{N}_])`, 'giu')
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('timeout')), ms)
    ),
  ])
}

async function extractVideoClips(
  video: { videoId: string; title: string; seconds: number; author?: { name: string } },
  cleanWord: string,
  wordRegex: RegExp,
  lang: string
): Promise<Clip[]> {
  let transcript: { text: string; offset: number; duration: number }[]

  try {
    transcript = await withTimeout(
      YoutubeTranscript.fetchTranscript(video.videoId, { lang }),
      4_000
    )
  } catch {
    try {
      transcript = await withTimeout(
        YoutubeTranscript.fetchTranscript(video.videoId),
        3_000
      )
    } catch {
      return []
    }
  }

  if (!transcript?.length) return []

  const lastOffset = transcript[transcript.length - 1]?.offset ?? 0
  const videoDurationSec = video.seconds ?? 0
  const hasLargeDuration = transcript.some((s) => (s.duration ?? 0) > 100)
  const isMs =
    hasLargeDuration ||
    (videoDurationSec > 0 && lastOffset > videoDurationSec * 2) ||
    lastOffset > 36_000
  const factor = isMs ? 1000 : 1

  const clips: Clip[] = []

  for (let i = 0; i < transcript.length; i++) {
    const seg = transcript[i]
    const segText = seg.text || ''

    if (/^\[.+\]$/.test(segText.trim())) continue

    wordRegex.lastIndex = 0
    if (!wordRegex.test(segText)) continue

    const wordTimeSec = seg.offset / factor
    const durationSec = (seg.duration ?? (isMs ? 3000 : 3)) / factor

    const before = transcript
      .slice(Math.max(0, i - 4), i)
      .map((s) => s.text)
      .filter((t) => !/^\[.+\]$/.test(t.trim()))
      .join(' ')
      .trim()

    const after = transcript
      .slice(i + 1, Math.min(transcript.length, i + 5))
      .map((s) => s.text)
      .filter((t) => !/^\[.+\]$/.test(t.trim()))
      .join(' ')
      .trim()

    clips.push({
      videoId: video.videoId,
      videoTitle: video.title ?? 'Untitled',
      channelName: video.author?.name ?? 'Unknown',
      thumbnailUrl: `https://i.ytimg.com/vi/${video.videoId}/mqdefault.jpg`,
      wordTime: wordTimeSec,
      startTime: Math.max(0, wordTimeSec - 1),
      endTime: wordTimeSec + durationSec + 2,
      contextBefore: before,
      matchedSegment: segText,
      contextAfter: after,
      word: cleanWord,
    })
  }

  return clips
}

export async function searchClips(
  word: string,
  lang: string,
  onBatch?: (clips: Clip[]) => void
): Promise<Clip[]> {
  const cleanWord = word.replace(/^["']|["']$/g, '').trim()
  const cacheKey = `${lang}:${cleanWord.toLowerCase()}`
  const cached = searchCache.get(cacheKey)
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    if (onBatch && cached.clips.length > 0) onBatch(cached.clips)
    return cached.clips
  }

  const searchResult = await withTimeout(yts(cleanWord), 6_000)
  const videos = searchResult.videos.slice(0, 8)
  if (!videos.length) return []

  const wordRegex = buildWordRegex(word)
  const allClips: Clip[] = []

  await Promise.allSettled(
    videos.map(async (video) => {
      const clips = await extractVideoClips(video, cleanWord, new RegExp(wordRegex.source, wordRegex.flags), lang)
      if (clips.length > 0) {
        allClips.push(...clips)
        onBatch?.(clips)
      }
    })
  )

  searchCache.set(cacheKey, { clips: allClips, ts: Date.now() })
  return allClips
}
