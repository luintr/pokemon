'use client';

import React, { useEffect, useRef, useState } from 'react';

import s from './style.module.scss';

type SearchBoxProps = {
  /** Trả về true nếu tìm thấy (ô tìm kiếm sẽ tự đóng) */
  onSearch: (query: string) => Promise<boolean>;
};

/**
 * Icon kính lúp. Bấm vào (hoặc phím "/") thì mở rộng sang trái thành ô nhập tên/số.
 * Esc hoặc bấm ra ngoài để đóng.
 */
const SearchBox = ({ onSearch }: SearchBoxProps): JSX.Element => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const rootRef = useRef<HTMLFormElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const close = () => {
    setOpen(false);
    setError(false);
    inputRef.current?.blur();
  };

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  // Phím tắt: "/" để mở, Esc để đóng
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement).tagName === 'INPUT';
      if (e.key === '/' && !typing) {
        e.preventDefault();
        setOpen(true);
      } else if (e.key === 'Escape') {
        close();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Bấm ra ngoài thì đóng
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) close();
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!open) {
      setOpen(true);
      return;
    }
    const value = query.trim();
    if (!value) {
      close();
      return;
    }
    setBusy(true);
    const found = await onSearch(value);
    setBusy(false);
    if (found) {
      setQuery('');
      close();
    } else {
      setError(true);
    }
  };

  return (
    <form
      ref={rootRef}
      role="search"
      className={`${s.search} ${open ? s.open : ''} ${error ? s.error : ''}`}
      onSubmit={handleSubmit}
    >
      <input
        ref={inputRef}
        className={s.input}
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setError(false);
        }}
        placeholder={error ? 'Not found, try again' : 'Name or number…'}
        aria-label="Search Pokémon by name or number"
        tabIndex={open ? 0 : -1}
        autoComplete="off"
        spellCheck={false}
      />
      <button
        type="submit"
        className={`${s.toggle} ${busy ? s.busy : ''}`}
        aria-label={open ? 'Search' : 'Open search'}
        aria-expanded={open}
      >
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden>
          <circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" strokeWidth="2" />
          <path d="M16 16l4.5 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </button>
    </form>
  );
};

export default SearchBox;
