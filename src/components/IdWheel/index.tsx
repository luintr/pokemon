'use client';

import { gsap } from 'gsap';
import React, { useCallback, useEffect, useRef, useState } from 'react';

import s from './style.module.scss';

type IdWheelProps = {
  selectedId: number;
  total: number;
  onSelect: (id: number) => void;
  /** 'y' = dọc (desktop), 'x' = ngang (mobile) */
  axis?: 'x' | 'y';
};

const ITEM_SIZE = 46; // khoảng cách giữa 2 số (px)
const SIDE_COUNT = 8; // số item render mỗi bên số đang chọn
const MAX_SCALE = 2.4; // độ phóng to của số ở giữa
const FLICK_PROJECTION = 260; // ms: vuốt nhanh thì bánh xe chạy tiếp bao xa

const spriteUrl = (id: number) =>
  `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`;

/**
 * Bánh xe chọn ID: kéo bằng chuột/tay, cuộn chuột, hoặc bấm vào số.
 * Số càng gần giữa càng to và rõ. Chỉ gọi onSelect khi đã dừng,
 * nên kéo qua 50 số cũng chỉ fetch 1 lần.
 */
const IdWheel = ({ selectedId, total, onSelect, axis = 'y' }: IdWheelProps): JSX.Element => {
  const rootRef = useRef<HTMLDivElement>(null);
  const [offset, setOffset] = useState(selectedId); // vị trí thực (số thực) đang nằm ở giữa
  const offsetRef = useRef(selectedId);
  const targetRef = useRef(selectedId);
  const tweenRef = useRef<gsap.core.Tween | null>(null);
  const [scrubbing, setScrubbing] = useState(false);

  const drag = useRef({
    active: false,
    moved: false,
    pressedId: 0,
    start: 0,
    startOffset: 0,
    last: 0,
    lastT: 0,
    velocity: 0,
  });
  const wheelTimer = useRef<ReturnType<typeof setTimeout>>();

  const clamp = useCallback((v: number) => Math.min(Math.max(v, 1), total), [total]);

  const apply = (v: number) => {
    offsetRef.current = v;
    setOffset(v);
  };

  const animateTo = useCallback((target: number) => {
    tweenRef.current?.kill();
    const proxy = { v: offsetRef.current };
    tweenRef.current = gsap.to(proxy, {
      v: target,
      duration: 0.55,
      ease: 'power3.out',
      onUpdate: () => apply(proxy.v),
    });
  }, []);

  const select = useCallback(
    (id: number) => {
      const target = clamp(Math.round(id));
      targetRef.current = target;
      animateTo(target);
      if (target !== selectedId) onSelect(target);
    },
    [animateTo, clamp, onSelect, selectedId]
  );

  // Đổi ID từ bên ngoài (phím mũi tên, tìm kiếm, region) thì bánh xe quay theo
  useEffect(() => {
    if (drag.current.active || targetRef.current === selectedId) return;
    targetRef.current = selectedId;
    animateTo(selectedId);
  }, [selectedId, animateTo]);

  useEffect(() => () => {
    tweenRef.current?.kill();
    clearTimeout(wheelTimer.current);
  }, []);

  // ---- Kéo ----
  const pos = (e: React.PointerEvent) => (axis === 'y' ? e.clientY : e.clientX);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    tweenRef.current?.kill();
    // Ghi lại số được bấm trước khi capture (sau capture, e.target luôn là khung bánh xe)
    const pressed = (e.target as HTMLElement).closest<HTMLElement>('[data-id]');
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = pos(e);
    drag.current = {
      active: true,
      moved: false,
      pressedId: pressed ? Number(pressed.dataset.id) : 0,
      start: p,
      startOffset: offsetRef.current,
      last: p,
      lastT: performance.now(),
      velocity: 0,
    };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d.active) return;
    const p = pos(e);
    if (!d.moved && Math.abs(p - d.start) > 4) {
      d.moved = true;
      setScrubbing(true);
    }
    if (!d.moved) return;

    // Kéo qua mép đầu/cuối thì có cảm giác "dây thun"
    const raw = d.startOffset - (p - d.start) / ITEM_SIZE;
    const over = raw < 1 ? raw - 1 : raw > total ? raw - total : 0;
    apply(over ? raw - over * 0.7 : raw);

    const now = performance.now();
    const dt = Math.max(now - d.lastT, 1);
    const v = -(p - d.last) / ITEM_SIZE / dt; // item / ms
    d.velocity = d.velocity * 0.3 + v * 0.7;
    d.last = p;
    d.lastT = now;
  };

  const onPointerUp = () => {
    const d = drag.current;
    if (!d.active) return;
    d.active = false;
    setScrubbing(false);

    if (!d.moved) {
      // Bấm (không kéo): chọn số được bấm
      // (không trúng số nào thì snap lại, phòng khi vừa ngắt animation giữa chừng)
      select(d.pressedId || offsetRef.current);
      return;
    }

    // Thả tay đã lâu mà không di chuyển thì không tính quán tính
    const idle = performance.now() - d.lastT > 80;
    const projected = offsetRef.current + (idle ? 0 : d.velocity * FLICK_PROJECTION);
    select(projected);
  };

  // ---- Cuộn chuột / trackpad ----
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      tweenRef.current?.kill();
      const delta = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      apply(clamp(offsetRef.current + delta / ITEM_SIZE / 2));
      setScrubbing(true);
      clearTimeout(wheelTimer.current);
      wheelTimer.current = setTimeout(() => {
        setScrubbing(false);
        select(offsetRef.current);
      }, 160);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [clamp, select]);

  // ---- Render ----
  const center = Math.round(offset);
  const from = Math.max(1, Math.floor(offset) - SIDE_COUNT);
  const to = Math.min(total, Math.ceil(offset) + SIDE_COUNT);
  const items: JSX.Element[] = [];

  for (let id = from; id <= to; id++) {
    const d = id - offset;
    const dist = Math.abs(d);
    const focus = Math.max(0, 1 - dist); // 1 ở chính giữa, 0 khi cách 1 số
    const scale = 1 + (MAX_SCALE - 1) * focus * focus;
    // Đẩy các số bên cạnh ra xa để không đè lên số lớn ở giữa
    const shift = d * ITEM_SIZE + Math.sign(d) * Math.min(dist, 1) * ITEM_SIZE * 0.55;
    const opacity = Math.max(0, 1 - dist * 0.13);
    const translate = axis === 'y' ? `translate3d(0, ${shift}px, 0)` : `translate3d(${shift}px, 0, 0)`;

    items.push(
      <button
        type="button"
        key={id}
        data-id={id}
        tabIndex={-1}
        className={`${s.item} ${id === center ? s.itemCenter : ''}`}
        style={{ transform: `${translate} scale(${scale})`, opacity }}
      >
        <span className={s.hash} style={{ opacity: focus }}>
          #
        </span>
        {id.toString().padStart(3, '0')}
      </button>
    );
  }

  return (
    <div
      ref={rootRef}
      className={`${s.wheel} ${axis === 'x' ? s.horizontal : s.vertical} ${scrubbing ? s.scrubbing : ''}`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      data-lenis-prevent
      role="slider"
      aria-label="Pokédex number"
      aria-valuemin={1}
      aria-valuemax={total}
      aria-valuenow={selectedId}
      tabIndex={0}
      onKeyDown={(e) => {
        // Phím ←→↑↓ đã có ở cấp trang; ở đây thêm PageUp/PageDown nhảy 10 số
        if (e.key === 'PageDown') {
          e.preventDefault();
          select(selectedId + 10);
        } else if (e.key === 'PageUp') {
          e.preventDefault();
          select(selectedId - 10);
        }
      }}
    >
      <div className={s.track}>{items}</div>
      <span className={s.marker} aria-hidden />

      {/* Xem trước sprite khi đang kéo: biết mình đang lướt qua con nào */}
      <div className={s.preview} aria-hidden>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img key={center} src={spriteUrl(clamp(center))} alt="" draggable={false} />
      </div>
    </div>
  );
};

export default IdWheel;
