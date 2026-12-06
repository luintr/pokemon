/**
 * Gọi API của chính app (src/app/api/*) từ trình duyệt.
 * Server lo việc gọi PokeAPI, gộp dữ liệu và cache.
 */

const getJson = async <T>(url: string): Promise<T> => {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.json();
};

export const fetchPokemonDetail = (id: number): Promise<PokemonDetailType> =>
  getJson<PokemonDetailType>(`/api/pokemon/${id}`);

export const fetchTotal = async (): Promise<number> => (await getJson<{ total: number }>('/api/pokemon')).total;

/** Trả về ID, hoặc null nếu không tìm thấy */
export const searchPokemonId = async (query: string): Promise<number | null> => {
  try {
    return (await getJson<{ id: number }>(`/api/search?q=${encodeURIComponent(query)}`)).id;
  } catch {
    return null;
  }
};
