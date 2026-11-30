import { NextRequest, NextResponse } from 'next/server'
import { searchClips } from '@/lib/youtube'

export const maxDuration = 60

export async function GET(req: NextRequest) {
  const word = req.nextUrl.searchParams.get('word')?.trim()
  const lang = req.nextUrl.searchParams.get('lang') || 'en'
  const stream = req.nextUrl.searchParams.get('stream') === '1'

  if (!word) {
    return NextResponse.json({ clips: [], total: 0, error: 'No word provided' })
  }

  if (word.length > 120) {
    return NextResponse.json({ clips: [], total: 0, error: 'Search term too long' })
  }

  if (stream) {
    const encoder = new TextEncoder()
    const readable = new ReadableStream({
      async start(controller) {
        try {
          await searchClips(word, lang, (batch) => {
            controller.enqueue(
              encoder.encode(JSON.stringify({ type: 'batch', clips: batch }) + '\n')
            )
          })
          controller.enqueue(encoder.encode(JSON.stringify({ type: 'done' }) + '\n'))
        } catch (err) {
          console.error('[/api/search stream] error:', err)
          controller.enqueue(
            encoder.encode(
              JSON.stringify({ type: 'error', error: 'Search failed — please try again' }) + '\n'
            )
          )
        } finally {
          controller.close()
        }
      },
    })

    return new Response(readable, {
      headers: {
        'Content-Type': 'application/x-ndjson; charset=utf-8',
        'Cache-Control': 'no-cache',
      },
    })
  }

  try {
    const clips = await searchClips(word, lang)
    return NextResponse.json({ clips, total: clips.length })
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err)
    console.error('[/api/search] error:', detail)
    return NextResponse.json(
      {
        clips: [],
        total: 0,
        error: `Search failed (${detail})`,
        hasKey: Boolean(process.env.YOUTUBE_API_KEY),
      },
      { status: 500 }
    )
  }
}
