import { fetchPriceIndex, indexCsv } from '@/libs/priceIndex';

export const revalidate = 3600;

export async function GET() {
  const index = await fetchPriceIndex();
  if (!index) return new Response('Noch keine Daten', { status: 404, headers: { 'Cache-Control': 'no-store' } });
  return new Response(indexCsv(index), { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="reifen-preisindex.csv"' } });
}
