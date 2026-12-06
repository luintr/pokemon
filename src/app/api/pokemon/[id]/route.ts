import { getPokemonDetail, PokeApiError } from '@Lib/pokeapi';

// Cache trên CDN của Vercel: người sau xem cùng con thì không cần gọi lại PokeAPI
const CACHE_HEADERS = {
  'Cache-Control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800',
};

/** GET /api/pokemon/94 -> dữ liệu đã gộp (pokemon + species + evolution) */
export async function GET(_req: Request, { params }: { params: { id: string } }): Promise<Response> {
  const id = Number(params.id);
  if (!Number.isInteger(id) || id < 1 || id > 10000) {
    return Response.json({ error: 'Invalid id' }, { status: 400 });
  }

  try {
    const data = await getPokemonDetail(id);
    return Response.json(data, { headers: CACHE_HEADERS });
  } catch (error) {
    const status = error instanceof PokeApiError && error.status === 404 ? 404 : 502;
    return Response.json({ error: status === 404 ? 'Not found' : 'Upstream error' }, { status });
  }
}
