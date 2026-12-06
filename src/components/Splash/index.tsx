'use client';

import { useEffect, useState } from 'react';

import s from './style.module.scss';

type SplashProps = {
  /** Data đầu tiên đã sẵn sàng (hoặc đã lỗi) */
  ready: boolean;
};

const MIN_SHOW = 1500; // ms: đủ cho 1 nhịp lắc, tránh nháy khi mạng nhanh
const OPEN_DURATION = 900;

/**
 * Màn mở đầu: Pokéball lắc như lúc đang bắt, rồi bật mở khi data đầu tiên đã về.
 * Chỉ chạy một lần mỗi lượt vào trang.
 */
const Splash = ({ ready }: SplashProps): JSX.Element | null => {
  const [phase, setPhase] = useState<'shake' | 'open' | 'done'>('shake');
  const [minElapsed, setMinElapsed] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setMinElapsed(true), MIN_SHOW);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (phase === 'shake' && ready && minElapsed) setPhase('open');
  }, [phase, ready, minElapsed]);

  useEffect(() => {
    if (phase !== 'open') return;
    const timer = setTimeout(() => setPhase('done'), OPEN_DURATION);
    return () => clearTimeout(timer);
  }, [phase]);

  if (phase === 'done') return null;

  return (
    <div className={`${s.splash} ${phase === 'open' ? s.open : ''}`} role="status" aria-label="Loading Pokédex">
      <div className={s.ball}>
        <span className={s.top} />
        <span className={s.bottom} />
        <span className={s.band} />
        <span className={s.button} />
      </div>
      <p className={s.label}>Loading Pokédex</p>
      <span className={s.flash} />
    </div>
  );
};

export default Splash;
