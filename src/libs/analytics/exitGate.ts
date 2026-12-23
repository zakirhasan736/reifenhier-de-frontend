/**
 * Shop exits need the js=1 marker that the site's script adds when a person
 * clicks (TrafficSource). A request without it gets this small page instead of
 * the AWIN address:
 *  - a real browser (script not ready yet, link opened from a message) continues
 *    to the shop by itself, or with the button when JavaScript is off;
 *  - a bot that only follows links stops here: no AWIN click, no logged click.
 */
export function needsExitGate(method: string, params: URLSearchParams): boolean {
  return method === 'GET' && params.get('js') !== '1'
}

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

export function exitGateHtml(pathAndQuery: string): string {
  return `<!doctype html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>Weiter zum Shop | Reifexa</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;font:16px/1.5 system-ui,sans-serif;color:#16171A;background:#F5F7FB}main{text-align:center;padding:24px}button{min-height:48px;padding:0 24px;border:0;border-radius:10px;background:#3A64F6;color:#fff;font:600 16px system-ui,sans-serif;cursor:pointer}</style>
</head><body><main><p>Sie werden zum Shop weitergeleitet …</p>
<form method="post" action="${esc(pathAndQuery)}"><input type="hidden" name="js" value="1"><button type="submit">Weiter zum Shop</button></form></main>
<script>var u=new URL(location.href);u.searchParams.set('js','1');location.replace(u.href)</script>
</body></html>`
}
