'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

const STORAGE_KEY = 'naroku_bgm_muted';
const AUDIO_BUTTON_SELECTOR =
  'button[title*="Swara"], button[title*="Suwara"], button[aria-label="Toggle Audio"]';

const DEFAULT_BGM = '/assets/audio/bgm-naroku.mp3';
const FOREST_BGM = '/assets/audio/bgm-hutan.mp3';
const CAVE_BGM = '/assets/audio/bgm-gua.mp3';

const CAVE_ROUTES = new Set(['/level2/gua']);

const FOREST_ROUTES = new Set([
  '/level2/alas',
  '/level2/macan',
  '/level2/kali',
  '/level2/kembang',
  '/level2/labirin',
  '/level2/pring',
  '/level2/jurang',
  '/level2/jamu',
  '/level2/padhepokan',
]);

export default function GlobalBgm() {
  const pathname = usePathname();
  const audioRef = useRef(null);
  const mutedRef = useRef(false);

  const normalizedPath = pathname ? pathname.replace(/\/$/, '') || '/' : '/';
  const isCave = CAVE_ROUTES.has(normalizedPath);
  const isForest = FOREST_ROUTES.has(normalizedPath);
  const targetSrc = isCave ? CAVE_BGM : isForest ? FOREST_BGM : DEFAULT_BGM;
  const targetVolume = isCave ? 0.5 : isForest ? 0.45 : 0.35;

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    audio.loop = true;

    try {
      mutedRef.current = localStorage.getItem(STORAGE_KEY) === 'true';
    } catch {
      mutedRef.current = false;
    }

    const syncButtons = () => {
      const label = mutedRef.current ? 'Uripake Swara (Musik Mati)' : 'Pateni Swara (Musik Murup)';
      document.querySelectorAll(AUDIO_BUTTON_SELECTOR).forEach((btn) => {
        btn.setAttribute('title', label);
        btn.setAttribute('aria-pressed', mutedRef.current ? 'false' : 'true');
      });
    };

    const tryPlay = () => {
      if (mutedRef.current) return;
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          // Autoplay diblokir browser; bakal murup pas klik/tombol pisanan.
        });
      }
    };

    // Coba puter langsung yen browser ngijini
    tryPlay();
    syncButtons();

    const handleFirstGesture = (e) => {
      const target = e.target;
      if (target instanceof Element && target.closest(AUDIO_BUTTON_SELECTOR)) {
        return;
      }
      if (!mutedRef.current && audio.paused) {
        tryPlay();
      }
    };

    const handleToggleClick = (e) => {
      const target = e.target;
      if (!(target instanceof Element)) return;
      if (!target.closest(AUDIO_BUTTON_SELECTOR)) return;

      mutedRef.current = !mutedRef.current;
      try {
        localStorage.setItem(STORAGE_KEY, String(mutedRef.current));
      } catch {
        // ignore storage error
      }

      if (mutedRef.current) {
        audio.pause();
      } else {
        tryPlay();
      }
      setTimeout(syncButtons, 0);
    };

    document.addEventListener('pointerdown', handleFirstGesture, { passive: true });
    document.addEventListener('keydown', handleFirstGesture, { passive: true });
    document.addEventListener('click', handleToggleClick, true);

    return () => {
      document.removeEventListener('pointerdown', handleFirstGesture);
      document.removeEventListener('keydown', handleFirstGesture);
      document.removeEventListener('click', handleToggleClick, true);
    };
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    audio.volume = targetVolume;

    const currentSrc = audio.getAttribute('src');
    if (currentSrc !== targetSrc) {
      audio.setAttribute('src', targetSrc);
      audio.load();
    }

    if (!mutedRef.current) {
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          // Autoplay diblokir browser; bakal murup pas klik/tombol pisanan.
        });
      }
    }
  }, [targetSrc, targetVolume]);

  return (
    <audio
      ref={audioRef}
      src={targetSrc}
      loop
      preload="auto"
      aria-hidden="true"
    />
  );
}
