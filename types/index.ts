export interface Clip {
  videoId: string
  videoTitle: string
  channelName: string
  thumbnailUrl: string
  wordTime: number       // exact second the word appears in the video
  startTime: number      // seek to this (wordTime - 3s)
  endTime: number        // stop/loop at this (wordTime + seg duration + 2s)
  contextBefore: string  // transcript text before the matched segment
  matchedSegment: string // the transcript segment containing the word
  contextAfter: string   // transcript text after the matched segment
  word: string           // the searched word (for highlighting)
}

export interface SearchResponse {
  clips: Clip[]
  total: number
  error?: string
}

export type Language = {
  code: string
  label: string
  ytCode: string // language code for youtube-transcript
}

export const LANGUAGES: Language[] = [
  { code: 'en', label: 'EN', ytCode: 'en' },
  { code: 'fr', label: 'FR', ytCode: 'fr' },
  { code: 'de', label: 'DE', ytCode: 'de' },
  { code: 'es', label: 'ES', ytCode: 'es' },
  { code: 'pt', label: 'PT', ytCode: 'pt' },
  { code: 'it', label: 'IT', ytCode: 'it' },
  { code: 'jp', label: 'JP', ytCode: 'ja' },
]
