import { buildLlms } from '@/libs/seo/llmsContent';

export const revalidate = 3600;

export async function GET() {
  return new Response(await buildLlms(false), { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, s-maxage=3600' } });
}
