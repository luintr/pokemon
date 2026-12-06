'use client';

import { gsap } from 'gsap';
import React, { useEffect, useRef, useState } from 'react';

import s from './style.module.scss';

type StatRadarProps = {
  stats: PokemonStatsType;
  /** Màu tô vùng stats (thường là màu type chính) */
  color: string;
  className?: string;
};

const AXES: { key: keyof PokemonStatsType; label: string }[] = [
  { key: 'hp', label: 'HP' },
  { key: 'attack', label: 'ATK' },
  { key: 'defense', label: 'DEF' },
  { key: 'speed', label: 'SPE' },
  { key: 'specialDefense', label: 'SPD' },
  { key: 'specialAttack', label: 'SPA' },
];

// Stats > 180 là cực hiếm (vd: Blissey HP 255) nên lấy 180 làm mốc đầy để hình không bị quá nhỏ
const MAX_STAT = 180;
const R = 96; // bán kính trong hệ toạ độ viewBox (-120..120)
const LABEL_R = R + 13;

const point = (i: number, r: number): [number, number] => {
  const angle = ((-90 + i * 60) * Math.PI) / 180;
  return [Math.cos(angle) * r, Math.sin(angle) * r];
};

const polygon = (values: number[]) =>
  values
    .map((v, i) => point(i, (Math.min(v, MAX_STAT) / MAX_STAT) * R).map((n) => n.toFixed(2)).join(','))
    .join(' ');

/** Biểu đồ radar 6 cạnh cho base stats. Đổi Pokémon thì hình "biến dạng" mượt sang hình mới. */
const StatRadar = ({ stats, color, className }: StatRadarProps): JSX.Element => {
  const target = AXES.map((a) => stats[a.key]);
  const [values, setValues] = useState<number[]>(() => target.map(() => 0));
  const proxyRef = useRef<number[]>(target.map(() => 0));

  const targetKey = target.join(',');
  useEffect(() => {
    const proxy = proxyRef.current;
    const tween = gsap.to(proxy, {
      ...Object.fromEntries(targetKey.split(',').map((v, i) => [i, Number(v)])),
      duration: 0.8,
      ease: 'power3.out',
      onUpdate: () => setValues([...proxy]),
    });
    return () => {
      tween.kill();
    };
  }, [targetKey]);

  return (
    <svg className={`${s.radar} ${className || ''}`} viewBox="-120 -120 240 240" aria-hidden>
      {/* Lưới */}
      {[0.25, 0.5, 0.75, 1].map((f) => (
        <polygon key={f} className={s.grid} points={polygon(AXES.map(() => MAX_STAT * f))} />
      ))}
      {AXES.map((_, i) => {
        const [x, y] = point(i, R);
        return <line key={i} className={s.axis} x1={0} y1={0} x2={x} y2={y} />;
      })}

      {/* Vùng stats */}
      <polygon className={s.shape} points={polygon(values)} style={{ fill: color, stroke: '#fff' }} />

      {/* Nhãn */}
      {AXES.map((a, i) => {
        const [x, y] = point(i, LABEL_R);
        return (
          <text key={a.key} className={s.label} x={x} y={y} textAnchor="middle" dominantBaseline="middle">
            <tspan className={s.labelName}>{a.label}</tspan>
            <tspan className={s.labelValue} dx={3}>
              {Math.round(values[i])}
            </tspan>
          </text>
        );
      })}
    </svg>
  );
};

export default StatRadar;
