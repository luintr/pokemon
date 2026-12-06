import { getSpeciesTotal } from '@Lib/pokeapi';

// Tạo sẵn lúc build, làm mới mỗi ngày (ISR)
export const revalidate = 86400;

/** GET /api/pokemon -> { total: 1025 } */
export async function GET(): Promise<Response> {
  try {
    return Response.json({ total: await getSpeciesTotal() });
  } catch {
    return Response.json({ error: 'Upstream error' }, { status: 502 });
  }
}
