'use client';

import { api, endpoints } from '@Api/base';
import { usePokeContext } from '@Api/store';
import EvolutionChain from '@Components/EvolutionChain';
import IdWheel from '@Components/IdWheel';
import MissingNo from '@Components/MissingNo';
import ScrambleText, { KATAKANA_CHARS } from '@Components/ScrambleText';
import SearchBox from '@Components/SearchBox';
import Splash from '@Components/Splash';
import StatRadar from '@Components/StatRadar';
import TopProgress from '@Components/TopProgress';
import { useDelayedFlag } from '@Hooks/useDelayedFlag';
import { useMediaQuery } from '@Hooks/useMediaQuery';
import { usePokemonColor } from '@Hooks/usePokemonColor';
import { DEFAULT_BG, getTypeBgColor, REGION_START_IDS, TYPE_BADGE_COLORS } from '@Utils/pokemonTypes';
import { formatHeight, formatWeight, officialArtworkUrl } from '@Utils/utils';
import React, { useCallback, useEffect, useRef, useState } from 'react';

import s from './style.module.scss';

const ZERO_STATS: PokemonStatsType = {
  hp: 0,
  attack: 0,
  defense: 0,
  specialAttack: 0,
  specialDefense: 0,
  speed: 0,
  total: 0,
};

const HomeModule = (): JSX.Element => {
  const { state, nextPokemon, prevPokemon, goTo, retry } = usePokeContext();
  const { pokeData, selectedId, total } = state;

  // ---- Trạng thái tải ----
  const isError = state.loadError === selectedId;
  // Đang chờ data của con vừa chọn (số thứ tự đã đổi nhưng data chưa về)
  const pending = !isError && (!pokeData || pokeData.id !== selectedId);
  // Tải nhanh (có cache / tải trước) thì không hiện loader để tránh nháy
  const showLoading = useDelayedFlag(pending, 150);
  const slowLoading = useDelayedFlag(pending, 300);
  const skeleton = showLoading || isError;

  const stageRef = useRef<HTMLElement>(null);
  const artworkRef = useRef<HTMLDivElement>(null);
  const regionsRef = useRef<HTMLElement>(null);
  const isMobile = useMediaQuery('(max-width: 767px)');

  // ---- Shiny ----
  const [shiny, setShiny] = useState(false);
  const dataImage = pokeData ? (shiny ? pokeData.imageShiny : pokeData.image) : undefined;
  // Đang tải: URL ảnh suy ra được từ ID nên hiện ngay dưới dạng bóng đen
  const imageSrc = showLoading ? officialArtworkUrl(selectedId, shiny) : dataImage;
  const imageId = showLoading ? selectedId : pokeData?.id;

  // ---- Màu nền theo Pokémon ----
  // Lấy màu theo ảnh của data (không theo bóng đen), để màu chỉ đổi cùng lúc với hiệu ứng lan màu
  const fallbackColor = getTypeBgColor(pokeData?.types);
  const bgColor = usePokemonColor(dataImage, fallbackColor);
  const visibleColorRef = useRef(DEFAULT_BG);

  useEffect(() => {
    // Đưa ra CSS variable để cả trang (body, watermark, nút...) dùng chung
    document.documentElement.style.setProperty('--poke-bg', bgColor);
    visibleColorRef.current = bgColor;
  }, [bgColor]);

  // ---- Hiệu ứng lan màu khi đổi Pokémon ----
  // Lớp dưới (stage) giữ màu cũ, lớp ripple mang màu mới loang ra từ giữa ảnh
  const [ripple, setRipple] = useState({ key: 0, base: DEFAULT_BG });
  const pokeId = pokeData?.id;

  useEffect(() => {
    if (!pokeId) return;
    const stage = stageRef.current;
    const art = artworkRef.current;
    if (stage && art) {
      const a = art.getBoundingClientRect();
      const b = stage.getBoundingClientRect();
      stage.style.setProperty('--rx', `${a.left - b.left + a.width / 2}px`);
      stage.style.setProperty('--ry', `${a.top - b.top + a.height / 2}px`);
    }
    setRipple((r) => ({ key: r.key + 1, base: visibleColorRef.current }));
  }, [pokeId]);

  // ---- Ảnh nghiêng theo chuột (chỉ máy có chuột) ----
  const onStagePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse') return;
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    const mx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const my = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    el.style.setProperty('--mx', mx.toFixed(3));
    el.style.setProperty('--my', my.toFixed(3));
  };
  const onStagePointerLeave = (e: React.PointerEvent<HTMLElement>) => {
    e.currentTarget.style.setProperty('--mx', '0');
    e.currentTarget.style.setProperty('--my', '0');
  };

  // ---- Tiếng kêu ----
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [cryCount, setCryCount] = useState(0); // đổi key để chạy lại sóng âm
  const [crying, setCrying] = useState(false);
  const skeletonRef = useRef(skeleton);
  skeletonRef.current = skeleton;

  const playCry = useCallback(() => {
    if (!pokeData?.cry || skeletonRef.current) return;
    audioRef.current?.pause();
    const audio = new Audio(pokeData.cry);
    audio.volume = 0.4;
    audioRef.current = audio;
    setCrying(true);
    setCryCount((c) => c + 1);
    audio.onended = () => setCrying(false);
    // File .ogg: Safari cũ có thể không phát được, khi đó chỉ bỏ qua
    audio.play().catch(() => setCrying(false));
  }, [pokeData?.cry]);

  useEffect(() => {
    // Đổi con thì dừng tiếng của con trước
    audioRef.current?.pause();
    setCrying(false);
  }, [pokeId]);

  // ---- Điều hướng bằng bàn phím ----
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        nextPokemon();
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        prevPokemon();
      } else if (e.key === 's' || e.key === 'S') {
        setShiny((v) => !v);
      } else if (e.key === ' ' && target.tagName !== 'BUTTON') {
        e.preventDefault();
        playCry();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [nextPokemon, prevPokemon, playCry]);

  // ---- Tìm kiếm theo số hoặc tên ----
  const handleSearch = useCallback(
    async (query: string): Promise<boolean> => {
      const value = query.trim().toLowerCase().replace(/^#/, '');
      const asNumber = Number(value);
      if (Number.isInteger(asNumber)) {
        if (asNumber < 1 || asNumber > total) return false;
        goTo(asNumber);
        return true;
      }
      try {
        // "mr mime" -> "mr-mime"
        const slug = value.replace(/[.'’]/g, '').replace(/\s+/g, '-');
        const res = await api.get(`${endpoints.pokemonSpecies.list}/${encodeURIComponent(slug)}`);
        goTo(res.data.id);
        return true;
      } catch {
        return false;
      }
    },
    [goTo, total]
  );

  // ---- Thanh region: tự cuộn để region đang chọn nằm giữa (mobile) ----
  const region = pokeData?.region;
  useEffect(() => {
    const bar = regionsRef.current;
    const active = bar?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!bar || !active || bar.scrollWidth <= bar.clientWidth) return;
    bar.scrollTo({
      left: active.offsetLeft - (bar.clientWidth - active.offsetWidth) / 2,
      behavior: 'smooth',
    });
  }, [region]);

  const regionsInRange = REGION_START_IDS.filter((r) => r.start <= total);
  const formattedId = `#${selectedId.toString().padStart(3, '0')}`;
  const typeColor = (pokeData && TYPE_BADGE_COLORS[pokeData.types[0]]) || '#fff';

  return (
    <div className={s.home}>
      <Splash ready={!!pokeData || isError} />
      <TopProgress active={slowLoading} />

      <section
        ref={stageRef}
        className={`${s.stage} ${skeleton ? s.loading : ''} ${isError ? s.errored : ''}`}
        aria-busy={pending}
        style={{ backgroundColor: ripple.base }}
        onPointerMove={onStagePointerMove}
        onPointerLeave={onStagePointerLeave}
      >
        <span key={ripple.key} className={s.ripple} aria-hidden />

        {/* Tên tiếng Nhật làm watermark */}
        {isError ? (
          // Tên tiếng Nhật của MissingNo
          <p key="jp-error" className={s.watermark} aria-hidden>
            ケツバン
          </p>
        ) : (
          pokeData?.japan_name && (
            <p key={`jp-${pokeData.id}`} className={s.watermark} aria-hidden>
              <ScrambleText
                text={pokeData.japan_name}
                scrambling={showLoading}
                charset={KATAKANA_CHARS}
                duration={600}
              />
            </p>
          )
        )}

        {/* Góc trên trái: số, tên, genus */}
        <header className={s.header}>
          <span className={s.number}>{formattedId}</span>
          <h1
            key={`name-${isError ? 'error' : pokeData?.id}`}
            className={s.name}
            aria-label={isError ? 'MissingNo.' : showLoading ? 'Loading' : pokeData?.name}
          >
            {isError ? 'MissingNo.' : <ScrambleText text={pokeData?.name ?? ''} scrambling={showLoading || !pokeData} />}
          </h1>
          {isError ? (
            <span className={`${s.genus} ${s.genusError}`}>Glitch Pokémon</span>
          ) : (
            pokeData?.genus && <span className={s.genus}>{pokeData.genus}</span>
          )}
        </header>

        {/* Góc trên phải: icon tìm kiếm */}
        <div className={s.searchSlot}>
          <SearchBox onSearch={handleSearch} />
        </div>

        {/* Ảnh chính */}
        <div ref={artworkRef} className={s.artwork}>
          <span className={s.halo} aria-hidden />
          <span className={s.ring} aria-hidden />

          {crying && (
            <span key={cryCount} className={s.waves} aria-hidden>
              <i />
              <i />
              <i />
            </span>
          )}

          {pokeData && (
            <div className={s.radar}>
              <StatRadar stats={skeleton ? ZERO_STATS : pokeData.stats} color={typeColor} />
            </div>
          )}

          <div className={s.tilt}>
            <div className={s.float}>
              {isError ? (
                <MissingNo seed={selectedId} />
              ) : (
                imageSrc && (
                <button
                  type="button"
                  className={s.artworkButton}
                  onClick={playCry}
                  aria-label={`Play ${pokeData?.name}'s cry`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {/* Cùng key khi data về -> chỉ đổi class, bóng đen "lật" sang màu thật bằng transition */}
                  <img
                    key={`${imageId}-${shiny}`}
                    src={imageSrc}
                    alt={showLoading ? '' : pokeData?.name}
                    className={`${s.artworkImg} ${showLoading ? s.silhouette : ''} ${
                      shiny && !showLoading ? s.artworkShiny : ''
                    }`}
                    draggable={false}
                  />
                </button>
                )
              )}
            </div>
          </div>
          <span className={s.groundShadow} aria-hidden />

          {/* Nút nhỏ: tiếng kêu + shiny */}
          <div className={s.tools}>
            <button
              type="button"
              className={`${s.tool} ${crying ? s.toolOn : ''}`}
              onClick={playCry}
              disabled={!pokeData?.cry || skeleton}
              aria-label="Play cry"
              title="Play cry (Space)"
            >
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden>
                <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4z" fill="currentColor" />
                <path
                  d="M15.5 8.5a5 5 0 010 7M18 6a8.5 8.5 0 010 12"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </svg>
            </button>
            <button
              type="button"
              className={`${s.tool} ${shiny ? s.toolOn : ''}`}
              onClick={() => setShiny((v) => !v)}
              aria-pressed={shiny}
              aria-label="Shiny"
              title="Shiny (S)"
            >
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden>
                <path
                  d="M12 2.5l1.9 5.6 5.6 1.9-5.6 1.9L12 17.5l-1.9-5.6L4.5 10l5.6-1.9L12 2.5zM18.5 15l.9 2.6 2.6.9-2.6.9-.9 2.6-.9-2.6-2.6-.9 2.6-.9.9-2.6z"
                  fill="currentColor"
                />
              </svg>
            </button>
          </div>
        </div>

        {/* Bên trái: thông số */}
        {pokeData && (
          <dl className={s.info}>
            <div>
              <dt>Height</dt>
              <dd>{formatHeight(pokeData.about.height)}</dd>
            </div>
            <div>
              <dt>Weight</dt>
              <dd>{formatWeight(pokeData.about.weight)}</dd>
            </div>
            <div>
              <dt>Abilities</dt>
              <dd className={s.capitalize}>
                {pokeData.about.abilities.map((a) => a.replace(/-/g, ' ')).join(' · ')}
              </dd>
            </div>
            <div>
              <dt>Gender</dt>
              <dd>
                {pokeData.about.breeding.gender.genderless
                  ? 'Genderless'
                  : `${pokeData.about.breeding.gender.male}% ♂ · ${pokeData.about.breeding.gender.female}% ♀`}
              </dd>
            </div>
            <div>
              <dt>Base stats total</dt>
              <dd>{pokeData.stats.total}</dd>
            </div>
          </dl>
        )}

        {/* Bên phải: type + bio + tiến hoá */}
        {pokeData && (
          <aside className={s.side}>
            <ul className={s.types}>
              {pokeData.types.map((type) => (
                <li
                  key={type}
                  className={s.typeBadge}
                  style={{ '--type-color': TYPE_BADGE_COLORS[type] || '#999' } as React.CSSProperties}
                >
                  <span className={s.typeDot} aria-hidden />
                  {type}
                </li>
              ))}
            </ul>
            {(pokeData.is_legendary || pokeData.is_mythical) && !skeleton && (
              <span className={s.rarity}>{pokeData.is_mythical ? 'Mythical' : 'Legendary'}</span>
            )}
            {isError ? (
              <div className={`${s.block} ${s.errorBlock}`} role="alert">
                <h2>Error</h2>
                <p>
                  Couldn&apos;t load {formattedId}. A wild glitch appeared! Check your connection and try again.
                </p>
                <button type="button" className={s.retry} onClick={retry}>
                  Try again
                </button>
              </div>
            ) : (
              pokeData.bio && (
                <div className={s.block}>
                  <h2>Bio</h2>
                  {/* span: để skeleton phủ theo từng dòng chữ */}
                  <p>
                    <span>{pokeData.bio}</span>
                  </p>
                </div>
              )
            )}
            <div className={s.block}>
              <h2>Evolution</h2>
              <EvolutionChain
                chain={pokeData.evolution}
                currentId={pokeData.id}
                onSelect={goTo}
                loading={skeleton}
              />
            </div>
          </aside>
        )}

        {/* Bánh xe ID: kéo, cuộn hoặc bấm */}
        <div className={s.ids}>
          <IdWheel selectedId={selectedId} total={total} onSelect={goTo} axis={isMobile ? 'x' : 'y'} />
        </div>

        {/* Nhãn dọc góc dưới trái */}
        <span className={s.vertical}>Pokédex — {pokeData?.region ?? ''} Region</span>

        <span className={s.hint} aria-hidden>
          ← → browse · / search · space cry · S shiny
        </span>

        {/* Thanh region phía dưới */}
        <nav ref={regionsRef} className={s.regions} aria-label="Regions">
          {regionsInRange.map((r) => (
            <button
              type="button"
              key={r.region}
              className={region === r.region ? s.regionActive : ''}
              aria-current={region === r.region ? 'true' : undefined}
              onClick={() => goTo(r.start)}
            >
              {r.region}
            </button>
          ))}
        </nav>
      </section>
    </div>
  );
};

export default HomeModule;
