import { useEffect, useState } from 'react';

/**
 * Chỉ trả về true khi `flag` đã true liên tục ít nhất `delay` ms.
 * Tắt thì trả về false ngay. Dùng cho loading: tải nhanh thì không hiện loader, tránh nháy.
 */
export function useDelayedFlag(flag: boolean, delay: number): boolean {
  const [on, setOn] = useState(false);

  useEffect(() => {
    if (!flag) {
      setOn(false);
      return;
    }
    const timer = setTimeout(() => setOn(true), delay);
    return () => clearTimeout(timer);
  }, [flag, delay]);

  return flag && on;
}
