import { useEffect, useState } from 'react';

// Cache theo URL ảnh: quay lại con đã xem thì có màu ngay
const cache = new Map<string, string>();

/**
 * Lấy màu chủ đạo của ảnh Pokémon rồi chỉnh lại để làm màu nền
 * (đủ tối để chữ trắng luôn đọc được).
 * Trong lúc ảnh đang load sẽ trả về `fallback` (vd: màu theo type).
 */
export function usePokemonColor(imageUrl: string | undefined, fallback: string): string {
  const [color, setColor] = useState<string>(fallback);

  useEffect(() => {
    if (!imageUrl) {
      setColor(fallback);
      return;
    }

    const cached = cache.get(imageUrl);
    if (cached) {
      setColor(cached);
      return;
    }

    // Hiện màu theo type ngay, tránh giữ màu của con trước
    setColor(fallback);

    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (cancelled) return;
      try {
        const extracted = extractBackgroundColor(img);
        if (extracted) {
          cache.set(imageUrl, extracted);
          setColor(extracted);
        }
      } catch (err) {
        console.error('Failed to extract color', err);
      }
    };
    img.src = imageUrl;

    return () => {
      cancelled = true;
    };
  }, [imageUrl, fallback]);

  return color;
}

const SAMPLE_SIZE = 64;
// Độ sáng tương đối tối đa của nền. 0.18 cho độ tương phản ~4.5:1 với chữ trắng.
const MAX_LUMINANCE = 0.18;

function extractBackgroundColor(img: HTMLImageElement): string | null {
  const canvas = document.createElement('canvas');
  canvas.width = SAMPLE_SIZE;
  canvas.height = SAMPLE_SIZE;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  // Thu nhỏ ảnh: nhanh hơn nhiều mà màu chủ đạo vẫn giữ nguyên
  ctx.drawImage(img, 0, 0, SAMPLE_SIZE, SAMPLE_SIZE);
  const data = ctx.getImageData(0, 0, SAMPLE_SIZE, SAMPLE_SIZE).data;

  // Gom các màu gần nhau vào chung một nhóm (4 bit mỗi kênh)
  const buckets: Record<number, { r: number; g: number; b: number; n: number; score: number }> = {};
  let bestKey = -1;
  let bestScore = 0;

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const a = data[i + 3];
    if (a < 200) continue; // nền trong suốt / viền mờ

    const [, s, l] = rgbToHsl(r, g, b);
    if (l < 0.12 || l > 0.92) continue; // viền đen, highlight trắng

    const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
    const bucket = buckets[key] || (buckets[key] = { r: 0, g: 0, b: 0, n: 0, score: 0 });
    bucket.r += r;
    bucket.g += g;
    bucket.b += b;
    bucket.n += 1;
    bucket.score += 0.3 + s; // ưu tiên màu tươi hơn màu xám

    if (bucket.score > bestScore) {
      bestScore = bucket.score;
      bestKey = key;
    }
  }

  const best = buckets[bestKey];
  if (!best) return null;

  const [h, s, l] = rgbToHsl(best.r / best.n, best.g / best.n, best.b / best.n);

  // Tinh chỉnh để làm nền: bớt chói, rồi hạ độ sáng tới khi chữ trắng đủ tương phản
  const sat = Math.min(s, 0.6);
  let light = Math.min(Math.max(l, 0.25), 0.5);
  while (light > 0.15 && relativeLuminance(hslToRgb(h, sat, light)) > MAX_LUMINANCE) {
    light -= 0.02;
  }

  return `hsl(${Math.round(h * 360)}, ${Math.round(sat * 100)}%, ${Math.round(light * 100)}%)`;
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];

  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h: number;
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return [h / 6, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  if (s === 0) return [l * 255, l * 255, l * 255];
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const hue = (t: number) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  return [hue(h + 1 / 3) * 255, hue(h) * 255, hue(h - 1 / 3) * 255];
}

function relativeLuminance([r, g, b]: [number, number, number]): number {
  const ch = (c: number) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b);
}
