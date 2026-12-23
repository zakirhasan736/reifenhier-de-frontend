import { NextRequest, NextResponse } from 'next/server'
import { captureServer } from '@/libs/serverSentry'
import { exitGateHtml, needsExitGate } from '@/libs/analytics/exitGate'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

function apiBase() {
  return (
    process.env.NEXT_PUBLIC_API_URL ||
    process.env.API_URL ||
    'https://api.reifexa.de'
  ).replace(/\/$/, '')
}

/**
 * Same-origin vendor bounce — ad blockers often block API paths like /out/.
 * Users hit www.reifexa.de/to?... then we 302 via backend /r/:token (neutral).
 */
/**
 * The visitor's IP as nginx gave it to us. The API is called from THIS server,
 * so without this header it only sees our own address (every click looked
 * like one US visitor). Used by the API for geo and bot bursts only.
 */
function clientIp(req: NextRequest): string {
  const first = (v: string | null) => (v || '').split(',')[0].trim()
  return (
    first(req.headers.get('cf-connecting-ip')) ||
    first(req.headers.get('x-real-ip')) ||
    first(req.headers.get('x-forwarded-for')) ||
    ''
  )
}

async function bounce(req: NextRequest, method: 'GET' | 'POST') {
  const url = new URL(req.url)
  let token = url.searchParams.get('t') || url.searchParams.get('token') || ''

  const params = new URLSearchParams(url.searchParams)

  if (method === 'POST') {
    try {
      const contentType = req.headers.get('content-type') || ''
      if (contentType.includes('application/json')) {
        const body = await req.json()
        token = String(body.t || body.token || token || '')
        Object.entries(body).forEach(([k, v]) => {
          if (v != null && k !== 't' && k !== 'token') {
            params.set(k, String(v))
          }
        })
      } else {
        const form = await req.formData()
        token = String(form.get('t') || form.get('token') || token || '')
        form.forEach((v, k) => {
          if (k !== 't' && k !== 'token') params.set(k, String(v))
        })
      }
    } catch {
      // ignore body parse errors
    }
  }

  if (!token) {
    return NextResponse.redirect(new URL('/produkte', req.url), 302)
  }

  // Not clicked in a browser (bot, link checker): no AWIN address, no logged click.
  if (needsExitGate(method, url.searchParams)) {
    return new NextResponse(exitGateHtml(url.pathname + url.search), {
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store, private',
        'X-Robots-Tag': 'noindex, nofollow',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
      },
    })
  }

  params.delete('t')
  params.delete('token')

  const upstream = `${apiBase()}/r/${encodeURIComponent(token)}${
    params.toString() ? `?${params.toString()}` : ''
  }`

  const forwardHeaders: HeadersInit = {
    // Never fall back to a UA that matches the backend bot filter
    // (reifexa-bounce would skip AWIN and send the shopper to /produkte).
    'user-agent':
      req.headers.get('user-agent') ||
      'Mozilla/5.0 (compatible; ReifexaExit/1.0)',
    accept: 'text/html,application/xhtml+xml',
    'x-forwarded-for':
      req.headers.get('x-forwarded-for') ||
      req.headers.get('x-real-ip') ||
      '',
    'cf-connecting-ip': req.headers.get('cf-connecting-ip') || '',
    'x-client-ip': clientIp(req),
    'cf-ipcountry': req.headers.get('cf-ipcountry') || '',
    referer: req.headers.get('referer') || '',
    // Let the backend skip prefetch/prerender requests (no AWIN click for them)
    'sec-purpose':
      req.headers.get('sec-purpose') || req.headers.get('purpose') || '',
  }

  try {
    // Ask the API for the AWIN URL (publisher id, merchant id, clickref) and
    // redirect the browser straight there from reifexa.de. A hung API must not
    // leave the shopper staring at a spinner (they give up and the click is
    // lost): after 6 s the browser is sent to the API's /r link itself, which
    // logs the click (deduped) and goes on to AWIN.
    const res = await fetch(upstream, {
      method: 'GET',
      redirect: 'manual',
      headers: forwardHeaders,
      cache: 'no-store',
      signal: AbortSignal.timeout(6000),
    })

    const location = res.headers.get('location')
    if (location) {
      const redirect = NextResponse.redirect(location, 302)
      redirect.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, private')
      redirect.headers.set('X-Robots-Tag', 'noindex, nofollow')
      // Origin-only referrer so AWIN sees clicks coming from reifexa.de
      redirect.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
      return redirect
    }

    // Fallback: send browser directly to backend /r (still better than /out)
    void captureServer(new Error(`/to: API answered ${res.status} without a redirect`), { area: 'vendor-exit' })
    return NextResponse.redirect(upstream, 302)
  } catch (err) {
    void captureServer(err, { area: 'vendor-exit' })
    return NextResponse.redirect(upstream, 302)
  }
}

export async function GET(req: NextRequest) {
  return bounce(req, 'GET')
}

/** HEAD probes (link checkers, previews) must not create AWIN clicks. */
export async function HEAD() {
  return new NextResponse(null, {
    status: 204,
    headers: { 'X-Robots-Tag': 'noindex, nofollow', 'Cache-Control': 'no-store' },
  })
}

export async function POST(req: NextRequest) {
  return bounce(req, 'POST')
}
