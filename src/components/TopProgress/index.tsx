'use client';

import { useEffect, useState } from 'react';

import s from './style.module.scss';

/**
 * Vạch tiến trình mảnh ở mép trên. Chỉ nên bật khi tải đã lâu (mạng chậm).
 * Chạy dần tới ~90% rồi đợi; xong thì chạy nốt 100% và mờ đi.
 */
const TopProgress = ({ active }: { active: boolean }): JSX.Element | null => {
  const [phase, setPhase] = useState<'idle' | 'running' | 'done'>('idle');

  useEffect(() => {
    if (active) {
      setPhase('running');
      return;
    }
    setPhase((p) => (p === 'running' ? 'done' : p));
  }, [active]);

  useEffect(() => {
    if (phase !== 'done') return;
    const timer = setTimeout(() => setPhase('idle'), 500);
    return () => clearTimeout(timer);
  }, [phase]);

  if (phase === 'idle') return null;
  return <div className={`${s.bar} ${phase === 'done' ? s.done : ''}`} aria-hidden />;
};

export default TopProgress;
