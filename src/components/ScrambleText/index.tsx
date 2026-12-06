'use client';

import { useEffect, useState } from 'react';

export const LATIN_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789#?!%';
export const KATAKANA_CHARS = 'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワンガギグゲゴザジズゼゾダヂヅデドバビブベボパピプペポー';

type ScrambleTextProps = {
  text: string;
  /** true: ký tự nhảy ngẫu nhiên liên tục (đang tải) */
  scrambling?: boolean;
  charset?: string;
  /** Thời gian giải mã từ trái sang phải khi có chữ mới (ms) */
  duration?: number;
};

const randomString = (length: number, charset: string) => {
  let out = '';
  for (let i = 0; i < length; i++) out += charset[Math.floor(Math.random() * charset.length)];
  return out;
};

/**
 * Chữ "giải mã": đang tải thì ký tự nhảy ngẫu nhiên, có chữ mới thì lộ dần từ trái sang phải.
 * Chỉ để trang trí: phần tử cha nên có aria-label là chữ thật.
 */
const ScrambleText = ({
  text,
  scrambling = false,
  charset = LATIN_CHARS,
  duration = 450,
}: ScrambleTextProps): JSX.Element => {
  const [display, setDisplay] = useState(text);

  useEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (scrambling) {
      if (reduceMotion) return;
      const length = Math.max(text.length, 4);
      const timer = setInterval(() => setDisplay(randomString(length, charset)), 70);
      return () => clearInterval(timer);
    }

    if (reduceMotion) {
      setDisplay(text);
      return;
    }

    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      const shown = Math.floor(progress * text.length);
      // giữ khoảng trắng / dấu gạch để hình dạng chữ ổn định
      const rest = text
        .slice(shown)
        .split('')
        .map((ch) => (/[\s-]/.test(ch) ? ch : randomString(1, charset)))
        .join('');
      setDisplay(text.slice(0, shown) + rest);
      if (progress < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [text, scrambling, charset, duration]);

  return <>{display}</>;
};

export default ScrambleText;
