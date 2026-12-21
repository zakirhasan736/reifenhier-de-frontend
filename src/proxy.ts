import { NextResponse, type NextRequest } from 'next/server';
import { SITE_URL } from '@/libs/seo/site';

/** www.reifexa.de — the one host Google should index. */
const CANONICAL = new URL(SITE_URL);
/** reifexa.de — the bare-domain twin that must never answer with a page. */
const BARE_HOST = CANONICAL.host.replace(/^www\./, '');

function requestHost(req: NextRequest): string {
  return (req.headers.get('x-forwarded-host') || req.headers.get('host') || '')
    .split(',')[0]
    .trim()
    .toLowerCase()
    .replace(/:\d+$/, '');
}

/**
 * 1. reifexa.de/… → 308 https://www.reifexa.de/… (path + query kept).
 *    Search Console showed both hosts serving the same pages ("Duplicate
 *    without user-selected canonical", "Alternate page with proper canonical
 *    tag"). 308 keeps the method, so POST /to clickouts still work.
 *    Only the exact bare host is redirected; localhost and preview hosts pass.
 *
 * 2. One URL per landing page: /reifen/205-55-R16 → 308 /reifen/205-55-r16,
 *    /marken/Continental → /marken/continental.
 */
/**
 * Ownership-verification files in /public (OpenAI business profile, Google
 * HTML file). Verifiers request them on the exact host they were given —
 * often the bare reifexa.de — and may not follow redirects, so these answer
 * 200 on both hosts instead of 308-ing to www.
 */
/**
 * HSTS: browsers always use https for reifexa.de and all subdomains for a
 * year, also on the bare-host redirect (that response must carry it too).
 * All subdomains in use (www, api, wp) serve https.
 */
const HSTS = 'max-age=31536000; includeSubDomains';
const withHsts = (res: NextResponse) => {
  res.headers.set('Strict-Transport-Security', HSTS);
  return res;
};

const VERIFICATION_FILE = /^\/(openai-business-profile-[a-f0-9]+|google[a-z0-9]+)\.html$/i;

export function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;

  if (VERIFICATION_FILE.test(pathname)) return withHsts(NextResponse.next());

  if (BARE_HOST !== CANONICAL.host && requestHost(req) === BARE_HOST) {
    return withHsts(
      NextResponse.redirect(`${CANONICAL.protocol}//${CANONICAL.host}${pathname}${search}`, 308)
    );
  }

  if (pathname.startsWith('/reifen/') || pathname.startsWith('/marken/')) {
    const lower = pathname.toLowerCase();
    if (lower !== pathname) {
      const url = req.nextUrl.clone();
      url.pathname = lower;
      url.search = search;
      return withHsts(NextResponse.redirect(url, 308));
    }
  }

  return withHsts(NextResponse.next());
}

export const config = {
  // Everything except build assets (they are fine on either host).
  matcher: ['/((?!_next/static|_next/image|favicon\\.png).*)'],
};
