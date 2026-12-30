'use client';

import { useEffect, useRef } from 'react';

const STORAGE_KEY = 'naroku_bgm_muted';
const AUDIO_BUTTON_SELECTOR =
  'button[title*="Swara"], button[title*="Suwara"], button[aria-label="Toggle Audio"]';

export default function GlobalBgm() {
  const audioRef = useRef(null);
  const mutedRef = useRef(false);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    audio.volume = 0.35;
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

  return (
    <audio
      ref={audioRef}
      src="/assets/audio/bgm-naroku.mp3"
      loop
      preload="auto"
      aria-hidden="true"
    />
  );
}
