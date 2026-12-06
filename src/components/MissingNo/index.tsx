'use client';

import React, { useMemo } from 'react';

import s from './style.module.scss';

const COLS = 7;
const ROWS = 9;

// Random có seed: cùng ID thì cùng hình, không đổi mỗi lần render
const seeded = (seed: number) => () => {
  seed = (seed * 9301 + 49297) % 233280;
  return seed / 233280;
};

/**
 * Hình lỗi kiểu MissingNo: khối pixel nhiễu, lệch màu RGB và giật hình.
 * Hiện ở chỗ ảnh Pokémon khi tải data lỗi.
 */
const MissingNo = ({ seed }: { seed: number }): JSX.Element => {
  const cells = useMemo(() => {
    const rand = seeded(seed + 7);
    return Array.from({ length: COLS * ROWS }, (_, i) => {
      const col = i % COLS;
      // MissingNo có dáng chữ L ngược: cột bên trái thấp hơn
      const empty = col < 3 && Math.floor(i / COLS) < 4;
      if (empty) return null;
      const r = rand();
      return r < 0.15 ? null : `rgba(255, 255, 255, ${(0.25 + r * 0.75).toFixed(2)})`;
    });
  }, [seed]);

  return (
    <div className={s.missingno} aria-hidden>
      <div className={s.grid} style={{ gridTemplateColumns: `repeat(${COLS}, 1fr)` }}>
        {cells.map((color, i) => (
          <span key={i} style={color ? { background: color } : undefined} />
        ))}
      </div>
    </div>
  );
};

export default MissingNo;
