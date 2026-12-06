/**
 * Gọi PokeAPI từ phía server (chỉ dùng trong Route Handlers ở src/app/api).
 * Trình duyệt không gọi PokeAPI trực tiếp nữa mà gọi /api/... của chính app.
 */
import { detectIdFromUrl, GENERATION_REGION_MAP, getEvolutionData } from '@Utils/utils';

const POKEAPI_BASE = process.env.POKEAPI_BASE_URL || 'https://pokeapi.co/api/v2';
const ONE_DAY = 60 * 60 * 24;

export class PokeApiError extends Error {
  constructor(
    public status: number,
    message: string
  ) {
    super(message);
  }
}

const pokeFetch = async (path: string): Promise<any> => {
  // Data PokeAPI gần như không đổi: Next cache kết quả 1 ngày
  const res = await fetch(`${POKEAPI_BASE}/${path}`, { next: { revalidate: ONE_DAY } });
  if (!res.ok) throw new PokeApiError(res.status, `PokeAPI ${res.status} for /${path}`);
  return res.json();
};

/** Gộp pokemon + species + evolution-chain thành đúng những field trang cần */
export const getPokemonDetail = async (id: number): Promise<PokemonDetailType> => {
  const [poke, species] = await Promise.all([pokeFetch(`pokemon/${id}`), pokeFetch(`pokemon-species/${id}`)]);
  const evolutionChain = await pokeFetch(`evolution-chain/${detectIdFromUrl(species.evolution_chain.url)}`);
  const evolution = await getEvolutionData(evolutionChain.chain);

  const genderRate: number = species.gender_rate; // -1 = không có giới tính
  const englishEntries = species.flavor_text_entries.filter((entry: any) => entry.language.name === 'en');
  const latestEntry = englishEntries[englishEntries.length - 1];
  const artwork = poke.sprites.other['official-artwork'];

  return {
    id,
    name: poke.name,
    is_legendary: species.is_legendary,
    is_mythical: species.is_mythical,
    japan_name: species.names.find((name: any) => name.language.name === 'ja')?.name || '',
    genus: species.genera.find((genus: any) => genus.language.name === 'en')?.genus || '',
    bio: latestEntry
      ? latestEntry.flavor_text
          .replace(/[\f\n\r­]+/g, ' ')
          .replace(/\s+/g, ' ')
          .trim()
      : '',
    image: artwork.front_default,
    imageShiny: artwork.front_shiny || artwork.front_default,
    cry: poke.cries?.latest || poke.cries?.legacy || '',
    region: GENERATION_REGION_MAP[species.generation.name],
    types: poke.types.map((type: any) => type.type.name),
    about: {
      species: species.name,
      height: poke.height,
      weight: poke.weight,
      abilities: poke.abilities.map((ability: any) => ability.ability.name),
      breeding: {
        gender: {
          genderless: genderRate === -1,
          male: genderRate === -1 ? 0 : 100 - genderRate * 12.5,
          female: genderRate === -1 ? 0 : genderRate * 12.5,
        },
        eggGroups: species.egg_groups.map((eggGroup: any) => eggGroup.name),
      },
    },
    stats: {
      hp: poke.stats[0].base_stat,
      attack: poke.stats[1].base_stat,
      defense: poke.stats[2].base_stat,
      specialAttack: poke.stats[3].base_stat,
      specialDefense: poke.stats[4].base_stat,
      speed: poke.stats[5].base_stat,
      total: poke.stats.reduce((acc: number, curr: any) => acc + curr.base_stat, 0),
    },
    evolution,
  };
};

/** Tổng số species (vd: 1025) */
export const getSpeciesTotal = async (): Promise<number> => {
  const data = await pokeFetch('pokemon-species?limit=1');
  return data.count;
};

/** Tìm ID theo tên: "mr mime" -> "mr-mime" -> 122 */
export const findSpeciesId = async (name: string): Promise<number> => {
  const slug = name
    .trim()
    .toLowerCase()
    .replace(/[.'’]/g, '')
    .replace(/\s+/g, '-');
  if (!/^[a-z0-9-]+$/.test(slug)) throw new PokeApiError(400, 'Invalid name');
  const data = await pokeFetch(`pokemon-species/${encodeURIComponent(slug)}`);
  return data.id;
};
