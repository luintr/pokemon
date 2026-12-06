// Màu nền tạm theo type: hiển thị ngay khi đổi Pokémon, trước khi lấy được màu từ ảnh.
// Đã chọn tông trầm để chữ trắng luôn đọc được.
export const TYPE_BG_COLORS: Record<string, string> = {
  normal: '#6d6a5c',
  fire: '#b4531f',
  water: '#3a62a8',
  electric: '#a8861a',
  grass: '#3f7a32',
  ice: '#3f8a8f',
  fighting: '#8f2a24',
  poison: '#7a3a82',
  ground: '#8f6f33',
  flying: '#6a5aa8',
  psychic: '#b03a62',
  bug: '#6b7a1c',
  rock: '#7d6c2a',
  ghost: '#4f3f75',
  dragon: '#4a2fb0',
  dark: '#4a3d33',
  steel: '#5f6f80',
  fairy: '#a8507a',
};

// Màu badge type: sáng hơn nền để nổi lên
export const TYPE_BADGE_COLORS: Record<string, string> = {
  normal: '#a8a77a',
  fire: '#ee8130',
  water: '#6390f0',
  electric: '#f7d02c',
  grass: '#7ac74c',
  ice: '#96d9d6',
  fighting: '#c22e28',
  poison: '#a33ea1',
  ground: '#e2bf65',
  flying: '#a98ff3',
  psychic: '#f95587',
  bug: '#a6b91a',
  rock: '#b6a136',
  ghost: '#735797',
  dragon: '#6f35fc',
  dark: '#705746',
  steel: '#b7b7ce',
  fairy: '#d685ad',
};

export const DEFAULT_BG = '#6e2e2e';

export const getTypeBgColor = (types?: string[]): string =>
  (types && types[0] && TYPE_BG_COLORS[types[0]]) || DEFAULT_BG;

// ID đầu tiên của mỗi thế hệ, dùng cho thanh điều hướng theo region
export const REGION_START_IDS: { region: string; start: number }[] = [
  { region: 'Kanto', start: 1 },
  { region: 'Johto', start: 152 },
  { region: 'Hoenn', start: 252 },
  { region: 'Sinnoh', start: 387 },
  { region: 'Unova', start: 494 },
  { region: 'Kalos', start: 650 },
  { region: 'Alola', start: 722 },
  { region: 'Galar', start: 810 },
  { region: 'Paldea', start: 906 },
];
