'use client';

import React from 'react';

import s from './style.module.scss';

type EvolutionChainProps = {
  chain: PokemonEvolutionType[];
  currentId: number;
  onSelect: (id: number) => void;
  /** Đang tải: hiện dạng skeleton (bóng đen + thanh mờ) */
  loading?: boolean;
};

/**
 * Chuỗi tiến hoá: các thẻ nhỏ nối bằng mũi tên, bấm để nhảy tới con đó.
 * Hỗ trợ rẽ nhánh (vd: Eevee): các con cùng bậc xếp chung một cột.
 */
const EvolutionChain = ({ chain, currentId, onSelect, loading = false }: EvolutionChainProps): JSX.Element => {
  if (chain.length <= 1) {
    return (
      <p className={`${s.none} ${loading ? s.loading : ''}`}>
        <span>This Pokémon does not evolve.</span>
      </p>
    );
  }

  const stages: PokemonEvolutionType[][] = [];
  chain.forEach((p) => {
    (stages[p.stage] = stages[p.stage] || []).push(p);
  });

  return (
    <ol className={`${s.chain} ${loading ? s.loading : ''}`} aria-busy={loading}>
      {stages.map((group, i) => (
        <React.Fragment key={i}>
          {i > 0 && (
            <li className={s.arrow} aria-hidden>
              <svg viewBox="0 0 24 24" width="16" height="16">
                <path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </li>
          )}
          <li className={`${s.stage} ${group.length > 3 ? s.stageWide : ''}`}>
            {group.map((p) => (
              <button
                type="button"
                key={p.id}
                className={`${s.card} ${p.id === currentId ? s.active : ''}`}
                onClick={() => onSelect(p.id)}
                disabled={loading}
                aria-current={p.id === currentId ? 'true' : undefined}
                title={p.name}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.image} alt="" loading="lazy" draggable={false} />
                <span>{p.name}</span>
              </button>
            ))}
          </li>
        </React.Fragment>
      ))}
    </ol>
  );
};

export default EvolutionChain;
