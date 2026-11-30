import { NextRequest, NextResponse } from 'next/server'

export interface DefinitionResult {
  word: string
  phonetic?: string
  partOfSpeech?: string
  definition?: string
}

const defCache = new Map<string, DefinitionResult | null>()

export async function GET(req: NextRequest) {
  const raw = req.nextUrl.searchParams.get('word')?.trim()
  const lang = req.nextUrl.searchParams.get('lang') || 'en'

  if (!raw || raw.includes(' ') || lang !== 'en') {
    return NextResponse.json({ result: null })
  }

  const word = raw.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, '').toLowerCase()
  if (!word) return NextResponse.json({ result: null })

  if (defCache.has(word)) {
    return NextResponse.json({ result: defCache.get(word) })
  }

  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 3000)

    const res = await fetch(
      `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`,
      { signal: controller.signal }
    )
    clearTimeout(timer)

    if (!res.ok) {
      defCache.set(word, null)
      return NextResponse.json({ result: null })
    }

    const data = await res.json()
    const entry = Array.isArray(data) ? data[0] : null
    if (!entry) {
      defCache.set(word, null)
      return NextResponse.json({ result: null })
    }

    const phonetic =
      entry.phonetic ||
      entry.phonetics?.find((p: { text?: string }) => p.text)?.text ||
      undefined

    const meaning = entry.meanings?.[0]
    const partOfSpeech = meaning?.partOfSpeech || undefined
    const definition = meaning?.definitions?.[0]?.definition || undefined

    const result: DefinitionResult = {
      word: entry.word || word,
      phonetic,
      partOfSpeech,
      definition,
    }

    defCache.set(word, result)
    return NextResponse.json({ result })
  } catch {
    return NextResponse.json({ result: null })
  }
}
