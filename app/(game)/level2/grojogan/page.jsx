'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { recordLevel2Mission, hasCompletedLevel2Mission } from '@/lib/level2Progress';
import MissionCompletedBanner from '@/components/game/MissionCompletedBanner';
import SceneLogo from '@/components/game/SceneLogo';

export default function Level2AdusAirTerjunPage() {
  const router = useRouter();
  const supabase = createClient();
  const audioCtxRef = useRef(null);
  const splashBoostTimerRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [waterFrame, setWaterFrame] = useState(0); // 0..4 (5-frame animasi putri dolanan banyu grojogan)
  const [fastSplash, setFastSplash] = useState(false);
  const [showStoryModal, setShowStoryModal] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);
  const navLockRef = useRef(false);
  const [missionCompleted, setMissionCompleted] = useState(false);
  const [isReplaying, setIsReplaying] = useState(false);

  useEffect(() => {
    router.prefetch('/level2/grojogan-resi');
    supabase.auth
      .getUser()
      .then(async ({ data: { user } }) => {
        if (!user) router.push('/login?role=murid');
        else {
          const done = await hasCompletedLevel2Mission(supabase, 'grojogan');
          setMissionCompleted(done);
        }
      })
      .finally(() => setLoading(false));
  }, [router, supabase]);

  // Loop Animasi 5-Frame Putri Rara Kuning & Rara Runting Dolanan Banyu Grojogan
  useEffect(() => {
    const intervalMs = fastSplash ? 115 : 190;
    const timer = setInterval(() => {
      setWaterFrame((prev) => (prev + 1) % 5);
    }, intervalMs);
    return () => clearInterval(timer);
  }, [fastSplash]);

  useEffect(() => {
    return () => {
      if (splashBoostTimerRef.current) clearTimeout(splashBoostTimerRef.current);
    };
  }, []);

  const playWaterfallChime = useCallback(() => {
    if (typeof window === 'undefined') return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!audioCtxRef.current && AudioCtx) audioCtxRef.current = new AudioCtx();
      const ctx = audioCtxRef.current;
      if (!ctx) return;
      if (ctx.state === 'suspended') ctx.resume();

      const now = ctx.currentTime;
      [587.33, 739.99, 880, 1174.66].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const s = now + i * 0.12;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, s);
        gain.gain.setValueAtTime(0.22, s);
        gain.gain.exponentialRampToValueAtTime(0.001, s + 0.5);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(s);
        osc.stop(s + 0.55);
      });
    } catch {
      // Ignore audio restriction
    }
  }, []);

  const handleTriggerSplash = useCallback(() => {
    setFastSplash(true);
    playWaterfallChime();
    if (splashBoostTimerRef.current) clearTimeout(splashBoostTimerRef.current);
    splashBoostTimerRef.current = setTimeout(() => setFastSplash(false), 1200);
  }, [playWaterfallChime]);

  const handleBanjur = useCallback(() => {
    if (navLockRef.current) return;
    navLockRef.current = true;
    playWaterfallChime();
    recordLevel2Mission(supabase, 'grojogan');
    router.push('/level2/grojogan-resi');
  }, [playWaterfallChime, router, supabase]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (showStoryModal || showHelpModal) return;
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        handleBanjur();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleBanjur, showHelpModal, showStoryModal]);

  if (loading) {
    return (
      <div className="w-screen h-screen bg-[#061712] flex flex-col items-center justify-center text-yellow-400 gap-3 font-sans select-none">
        <div className="w-10 h-10 border-4 border-yellow-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm tracking-wide text-amber-200">Mbukak Adegan Lv 2 – Adus ing Grojogan...</p>
      </div>
    );
  }

  const waterFramePct = (waterFrame / 4) * 100;

  return (
    <div className="relative w-screen h-screen bg-[#061712] text-stone-100 flex flex-col items-center justify-center overflow-hidden select-none font-sans">
      {/* Preload Spritesheet 5-Frame Putri Dolanan Banyu */}
      <div className="hidden" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/assets/level2/grojogan-water-sheet.png" alt="" />
      </div>

      {/* Container Utama 16:9 (1024 x 576) */}
      <div className="relative w-full h-full max-w-[calc(100vh*16/9)] max-h-[calc(100vw*9/16)] aspect-[16/9] overflow-hidden shadow-2xl select-none">
        {/* LAYER 1: Background Bersih Grojogan Tanpa Putri */}
        <Image
          src="/assets/level2/screen_grojogan_clean.jpg"
          alt="Lv 2 – Adus ing Grojogan Rara Kuning"
          fill
          priority
          sizes="100vw"
          className="object-contain object-center z-0"
        />
        <SceneLogo variant="grojogan" />

        {/* LAYER 2: Animasi Sprite 5-Frame Rara Kuning & Rara Runting Main Air */}
        <div
          onClick={handleTriggerSplash}
          title="Klik kanggo nyipratake banyu suci grojogan!"
          aria-label="Rara Kuning lan Rara Runting dolanan banyu ing grojogan"
          className="absolute z-10 cursor-pointer"
          style={{
            left: '24.2%',
            top: '27.4%',
            width: '65.2%',
            height: '61.2%',
            backgroundImage: "url('/assets/level2/grojogan-water-sheet.png')",
            backgroundSize: '500% 100%',
            backgroundPosition: `${waterFramePct}% 0%`,
            backgroundRepeat: 'no-repeat',
          }}
        />

        {/* LAYER 3: Masking Watu Ngarep, Kembang Jepun & Tombol Banjur */}
        <Image
          src="/assets/level2/screen_grojogan_fg.png"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-contain object-center pointer-events-none z-15"
        />

        {/* ========================================================
            TOP NAVBAR HITBOXES
           ======================================================== */}
        <Link
          href="/beranda"
          title="Rara Kuning - Bali menyang Beranda"
          className="absolute left-[1.8%] top-[1.0%] w-[20%] h-[7.2%] rounded-md bg-transparent hover:bg-yellow-400/10 cursor-pointer z-30"
        />

        <button
          type="button"
          onClick={() => setShowStoryModal(true)}
          title="Waca Katrangan Crita Air Terjun Rara Kuning"
          className="absolute left-[83.8%] top-[1.2%] w-[4.0%] h-[6.8%] rounded-full bg-transparent hover:bg-yellow-400/20 cursor-pointer z-30"
        >
          <span className="sr-only">Katrangan Crita</span>
        </button>

        <button
          type="button"
          onClick={() => setShowHelpModal(true)}
          title="Pituduh Pasinaon"
          className="absolute left-[89.1%] top-[1.2%] w-[4.0%] h-[6.8%] rounded-full bg-transparent hover:bg-yellow-400/20 cursor-pointer z-30"
        >
          <span className="sr-only">Pituduh</span>
        </button>

        <button
          type="button"
          onClick={() => setAudioPlaying((p) => !p)}
          title={audioPlaying ? 'Pateni Swara' : 'Uripake Swara'}
          className="absolute left-[94.4%] top-[1.2%] w-[4.0%] h-[6.8%] rounded-full bg-transparent hover:bg-yellow-400/20 cursor-pointer z-30 flex items-center justify-center"
        >
          {audioPlaying && (
            <span className="w-2.5 h-2.5 rounded-full bg-yellow-400 animate-ping opacity-80" />
          )}
          <span className="sr-only">Audio</span>
        </button>

        {/* Hitbox Kothak Katrangan Crita (Kiwa) */}
        <div
          onClick={() => setShowStoryModal(true)}
          title="Klik kanggo maca Katrangan Crita Air Terjun Rara Kuning"
          className="absolute left-[2.5%] top-[13.5%] w-[29.2%] h-[42.8%] rounded-3xl bg-transparent hover:bg-yellow-400/5 cursor-pointer z-20 transition-all"
        />

        {/* ========================================================
            TOMBOL TRANSPARAN PRESISI ING NDUWUR TOMBOL "▶ BANJUR"
           ======================================================== */}
        <button
          type="button"
          onClick={handleBanjur}
          title="Banjur menyang adegan sabanjure"
          aria-label="Banjur"
          className="absolute left-[79.1%] top-[86.9%] w-[18.0%] h-[8.3%] rounded-full bg-transparent hover:bg-yellow-300/20 hover:ring-2 hover:ring-yellow-300 hover:shadow-[0_0_28px_rgba(250,204,21,0.75)] active:scale-[0.98] transition-all duration-200 cursor-pointer z-35 flex items-center justify-center"
        >
          <span className="sr-only">Banjur</span>
        </button>

        {/* Navigasi Cilik Bali menyang Gladhen Nulis Jamu */}
        <div className="absolute top-[9.4%] right-3 z-30">
          <Link
            href="/level2/gladhen-jamu"
            className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-stone-950/80 hover:bg-stone-900 border border-yellow-500/50 text-yellow-300 text-[10px] sm:text-xs font-bold backdrop-blur-md shadow-md active:scale-95 transition-all"
          >
            <span>⬅</span> Gladhen Nulis
          </Link>
        </div>
      </div>

      {/* Modal Katrangan Crita */}
      {showStoryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/85 backdrop-blur-md font-sans">
          <div className="relative max-w-lg w-full bg-stone-900 border-2 border-yellow-500/80 rounded-2xl p-6 shadow-2xl text-stone-100 space-y-4">
            <h3 className="text-xl font-serif font-black text-yellow-400 flex items-center gap-2">
              <span>📖</span> Katrangan Crita: Air Terjun Rara Kuning
            </h3>
            <div className="space-y-3 text-xs sm:text-sm text-stone-300 font-serif leading-relaxed">
              <p>
                Saliyane ngombe jamu racikan Resi Darmo, Rara Kuning lan Rara Runting uga kerep adus reresik awak ing grojogan suci ing lereng Gunung Wilis, Nganjuk.
              </p>
              <p className="p-3 rounded-xl bg-cyan-950/45 border border-cyan-500/35 text-cyan-100">
                Banyu ing kono dipercaya nduwèni khasiat nyegeraké awak lan mbiyantu marasaké penyakit kulit sarta lelara sing disandhang para putri.
              </p>
            </div>
            <div className="flex justify-between items-center pt-1">
              <button
                type="button"
                onClick={() => setShowStoryModal(false)}
                className="px-4 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-300 font-bold text-xs cursor-pointer"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowStoryModal(false);
                  handleBanjur();
                }}
                className="px-5 py-2 rounded-xl bg-yellow-500 hover:bg-yellow-400 text-stone-950 font-black text-xs shadow-md cursor-pointer"
              >
                Banjur ▶
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Pituduh */}
      {showHelpModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/85 backdrop-blur-md font-sans">
          <div className="relative max-w-md w-full bg-stone-900 border-2 border-yellow-500/80 rounded-2xl p-6 shadow-2xl text-stone-100 space-y-3">
            <h3 className="text-lg font-serif font-black text-yellow-400 flex items-center gap-2">
              <span>❓</span> Pituduh Pasinaon
            </h3>
            <p className="text-xs sm:text-sm text-stone-300 leading-relaxed font-serif">
              Wacanen <strong>Katrangan Crita</strong> ing kothak sisih kiwa lan gatekna Rara Kuning sarta Rara Runting sing lagi ciblon ing grojogan, banjur klik tombol kuning <strong>▶ Banjur</strong> ing pojok tengen ngisor kanggo nglajengake crita!
            </p>
            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setShowHelpModal(false)}
                className="px-4 py-2 rounded-xl bg-yellow-500 hover:bg-yellow-400 text-stone-950 font-black text-xs shadow-md cursor-pointer"
              >
                Ngerti
              </button>
            </div>
          </div>
        </div>
      )}
      <MissionCompletedBanner
        isCompleted={missionCompleted}
        isReplaying={isReplaying}
        onReplay={() => setIsReplaying(true)}
        nextHref="/level2/grojogan-resi"
        nextLabel="Rawuhe Resi"
      />
    </div>
  );
}
