import { fetchPriceIndex, indexSvg } from '@/libs/priceIndex';

export const revalidate = 3600;

export async function GET() {
  const index = await fetchPriceIndex();
  if (!index) return new Response('Noch keine Daten', { status: 404, headers: { 'Cache-Control': 'no-store' } });
  return new Response(indexSvg(index), { headers: { 'Content-Type': 'image/svg+xml; charset=utf-8' } });
}
