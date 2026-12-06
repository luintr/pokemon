import { findSpeciesId, PokeApiError } from '@Lib/pokeapi';

/** GET /api/search?q=mr%20mime -> { id: 122 } hoặc 404 */
export async function GET(req: Request): Promise<Response> {
  const q = new URL(req.url).searchParams.get('q') || '';
  if (!q.trim() || q.length > 50) {
    return Response.json({ error: 'Missing query' }, { status: 400 });
  }

  try {
    const id = await findSpeciesId(q);
    return Response.json({ id }, { headers: { 'Cache-Control': 'public, s-maxage=86400' } });
  } catch (error) {
    const status = error instanceof PokeApiError && error.status < 500 ? 404 : 502;
    return Response.json({ error: 'Not found' }, { status });
  }
}
