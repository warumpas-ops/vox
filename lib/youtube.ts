import type { Clip } from '@/types'

const searchCache = new Map<string, { clips: Clip[]; ts: number }>()
const CACHE_TTL_MS = 10 * 60 * 1000 // 10 minutes

interface CandidateVideo {
  videoId: string
  title: string
  seconds: number
  author?: { name: string }
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export function buildWordRegex(rawQuery: string): RegExp {
  const cleaned = rawQuery.replace(/^["']|["']$/g, '').trim()
  const escaped = escapeRegex(cleaned)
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

async function searchViaYouTubeApi(query: string, apiKey: string): Promise<CandidateVideo[]> {
  const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoCaption=closedCaption&maxResults=8&q=${encodeURIComponent(query)}&key=${encodeURIComponent(apiKey)}`
  const res = await withTimeout(fetch(url), 5_000)
  if (!res.ok) throw new Error(`YouTube API ${res.status}`)
  const data = await res.json()
  return (data.items || [])
    .filter((item: any) => item?.id?.videoId)
    .map((item: any) => ({
      videoId: item.id.videoId,
      title: item.snippet?.title ?? 'Untitled',
      seconds: 0,
      author: { name: item.snippet?.channelTitle ?? 'Unknown' },
    }))
}

async function searchViaInnerTube(query: string): Promise<CandidateVideo[]> {
  const res = await withTimeout(
    fetch('https://www.youtube.com/youtubei/v1/search?prettyPrint=false', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
      },
      body: JSON.stringify({
        context: {
          client: {
            clientName: 'WEB',
            clientVersion: '2.20240401.05.00',
            hl: 'en',
            gl: 'US',
          },
        },
        query,
      }),
    }),
    6_000
  )
  if (!res.ok) throw new Error(`InnerTube search ${res.status}`)
  const data = await res.json()

  const videos: CandidateVideo[] = []
  const sections =
    data?.contents?.twoColumnSearchResultsRenderer?.primaryContents
      ?.sectionListRenderer?.contents ?? []

  for (const section of sections) {
    const items = section?.itemSectionRenderer?.contents ?? []
    for (const item of items) {
      const vr = item?.videoRenderer
      if (!vr?.videoId) continue
      const title =
        vr.title?.runs?.map((r: any) => r.text).join('') ?? 'Untitled'
      const authorName =
        vr.ownerText?.runs?.[0]?.text ?? 'Unknown'
      videos.push({
        videoId: vr.videoId,
        title,
        seconds: 0,
        author: { name: authorName },
      })
      if (videos.length >= 8) return videos
    }
  }
  return videos
}

async function findCandidateVideos(query: string): Promise<CandidateVideo[]> {
  const apiKey = process.env.YOUTUBE_API_KEY
  if (apiKey) {
    try {
      const apiVideos = await searchViaYouTubeApi(query, apiKey)
      if (apiVideos.length > 0) return apiVideos
    } catch (err) {
      console.warn('[youtube] YouTube Data API failed, falling back:', err)
    }
  }

  try {
    const { default: yts } = await import('yt-search')
    const searchResult = await withTimeout(yts(query), 6_000)
    if (searchResult.videos?.length) {
      return searchResult.videos.slice(0, 8)
    }
  } catch (err) {
    console.warn('[youtube] yt-search failed, falling back to InnerTube:', err)
  }

  return searchViaInnerTube(query)
}

interface TranscriptSeg {
  text: string
  offset: number
  duration: number
}

async function fetchTranscriptViaInnerTube(
  videoId: string,
  lang: string
): Promise<TranscriptSeg[]> {
  const playerRes = await withTimeout(
    fetch('https://www.youtube.com/youtubei/v1/player?prettyPrint=false', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'com.google.android.youtube/19.09.37 (Linux; U; Android 11) gzip',
      },
      body: JSON.stringify({
        context: {
          client: {
            clientName: 'ANDROID',
            clientVersion: '19.09.37',
            androidSdkVersion: 30,
            hl: lang,
          },
        },
        videoId,
      }),
    }),
    5_000
  )

  if (!playerRes.ok) return []
  const playerData = await playerRes.json()
  const tracks: any[] =
    playerData?.captions?.playerCaptionsTracklistRenderer?.captionTracks ?? []
  if (!tracks.length) return []

  const preferred =
    tracks.find((t) => t.languageCode === lang) ||
    tracks.find((t) => t.languageCode?.startsWith(lang)) ||
    tracks[0]

  if (!preferred?.baseUrl) return []

  const capUrl = `${preferred.baseUrl}&fmt=json3`
  const capRes = await withTimeout(fetch(capUrl), 4_000)
  if (!capRes.ok) return []
  const capData = await capRes.json()

  const events: any[] = capData?.events ?? []
  const segs: TranscriptSeg[] = []

  for (const ev of events) {
    if (!ev.segs || typeof ev.tStartMs !== 'number') continue
    const text = ev.segs
      .map((s: any) => s.utf8 ?? '')
      .join('')
      .replace(/\s+/g, ' ')
      .trim()
    if (!text) continue
    segs.push({
      text,
      offset: ev.tStartMs,
      duration: ev.dDurationMs ?? 3000,
    })
  }

  return segs
}

async function fetchVideoTranscript(
  videoId: string,
  lang: string
): Promise<TranscriptSeg[]> {
  try {
    const { YoutubeTranscript } = await import('youtube-transcript')
    const t = await withTimeout(
      YoutubeTranscript.fetchTranscript(videoId, { lang }),
      4_000
    )
    if (t?.length) return t
  } catch {}

  try {
    const { YoutubeTranscript } = await import('youtube-transcript')
    const t = await withTimeout(
      YoutubeTranscript.fetchTranscript(videoId),
      3_000
    )
    if (t?.length) return t
  } catch {}

  try {
    return await fetchTranscriptViaInnerTube(videoId, lang)
  } catch {
    return []
  }
}

async function extractVideoClips(
  video: CandidateVideo,
  cleanWord: string,
  wordRegex: RegExp,
  lang: string
): Promise<Clip[]> {
  const transcript = await fetchVideoTranscript(video.videoId, lang)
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

  const videos = await findCandidateVideos(cleanWord)
  if (!videos.length) return []

  const wordRegex = buildWordRegex(word)
  const allClips: Clip[] = []

  await Promise.allSettled(
    videos.map(async (video) => {
      const clips = await extractVideoClips(
        video,
        cleanWord,
        new RegExp(wordRegex.source, wordRegex.flags),
        lang
      )
      if (clips.length > 0) {
        allClips.push(...clips)
        onBatch?.(clips)
      }
    })
  )

  if (allClips.length > 0) {
    searchCache.set(cacheKey, { clips: allClips, ts: Date.now() })
  }
  return allClips
}
