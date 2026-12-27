'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { recordLevel2Mission } from '@/lib/level2Progress';

export default function Level2PungkasanPage() {
  const router = useRouter();
  const supabase = createClient();
  const audioCtxRef = useRef(null);
  const navLockRef = useRef(false);

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    router.prefetch('/level3');
    supabase.auth
      .getUser()
      .then(({ data: { user } }) => {
        if (!user) router.push('/login?role=murid');
        else recordLevel2Mission(supabase, 'pungkasan');
      })
      .finally(() => setLoading(false));
  }, [router, supabase]);

  const playFinaleFanfare = useCallback(() => {
    if (typeof window === 'undefined') return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!audioCtxRef.current && AudioCtx) audioCtxRef.current = new AudioCtx();
      const ctx = audioCtxRef.current;
      if (!ctx) return;
      if (ctx.state === 'suspended') ctx.resume();

      const now = ctx.currentTime;
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const s = now + i * 0.12;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, s);
        gain.gain.setValueAtTime(0.24, s);
        gain.gain.exponentialRampToValueAtTime(0.001, s + 0.55);
        osc.connect(gain);
        osc.connect(ctx.destination);
        osc.start(s);
        osc.stop(s + 0.6);
      });
    } catch {
      // Ignore audio restriction
    }
  }, []);

  const goLevel3 = useCallback(() => {
    if (navLockRef.current) return;
    navLockRef.current = true;
    playFinaleFanfare();
    recordLevel2Mission(supabase, 'pungkasan');
    router.push('/level3');
  }, [playFinaleFanfare, router, supabase]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        goLevel3();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goLevel3]);

  if (loading) {
    return (
      <div className="w-screen h-screen bg-[#06140d] flex flex-col items-center justify-center text-yellow-400 gap-3 font-sans select-none">
        <div className="w-10 h-10 border-4 border-yellow-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-amber-200">Mbukak Lv 2 – Pungkasan...</p>
      </div>
    );
  }

  return (
    <div className="relative w-screen h-screen bg-[#06140d] text-stone-100 flex items-center justify-center overflow-hidden select-none font-sans">
      {/* Container 16:9 (1280 x 720) */}
      <div className="relative w-full h-full max-w-[calc(100vh*16/9)] max-h-[calc(100vw*9/16)] aspect-[16/9] overflow-hidden shadow-2xl select-none">
        <Image
          src="/assets/level2/screen_pungkasan_lv2.jpg"
          alt="Lv 2 – Pungkasan: Asal-usul Grojogan Rara Kuning"
          fill
          priority
          sizes="100vw"
          className="object-contain object-center"
        />

        {/* Top Navbar Hitboxes (Unified 16:9 Header) */}
        <Link href="/beranda" title="Rara Kuning - Bali menyang Beranda" className="absolute left-[1.5%] top-[0.5%] w-[28.0%] h-[8.5%] rounded-md bg-transparent hover:bg-yellow-400/10 cursor-pointer z-30" />
        <Link href="/beranda" title="Menu" className="absolute left-[33.0%] top-[1.5%] w-[6.2%] h-[6.5%] rounded-md bg-transparent hover:bg-yellow-400/15 cursor-pointer z-30" />
        <Link href="/cptp" title="CP/TP" className="absolute left-[42.8%] top-[1.5%] w-[7.0%] h-[6.5%] rounded-md bg-transparent hover:bg-yellow-400/15 cursor-pointer z-30" />
        <Link href="/profile" title="Profil Murid" className="absolute left-[53.2%] top-[1.5%] w-[11.2%] h-[6.5%] rounded-md bg-transparent hover:bg-yellow-400/15 cursor-pointer z-30" />
        <Link href="/pengembang" title="Profil Pengembang" className="absolute left-[67.8%] top-[1.5%] w-[16.8%] h-[6.5%] rounded-md bg-transparent hover:bg-yellow-400/15 cursor-pointer z-30" />

        {/* Tombol Bali Cilik */}
        <div className="absolute top-[19.5%] left-3 z-30">
          <Link
            href="/level2/grojogan-resi"
            className="px-3 py-1 rounded-full bg-stone-950/85 hover:bg-stone-900 border border-yellow-500/50 text-yellow-300 text-[10px] sm:text-xs font-bold shadow"
          >
            ⬅ Bali
          </Link>
        </div>

        {/* Tombol Transparan: ▶ Bacut -> Level 3 */}
        <button
          type="button"
          onClick={goLevel3}
          title="Bacut menyang Level 3"
          aria-label="Bacut menyang Level 3"
          className="absolute left-[77.8%] top-[86.2%] w-[18.4%] h-[9.4%] rounded-full bg-transparent hover:bg-yellow-300/20 hover:ring-2 hover:ring-yellow-300 hover:shadow-[0_0_28px_rgba(250,204,21,0.75)] active:scale-[0.98] transition-all duration-200 cursor-pointer z-35"
        >
          <span className="sr-only">Bacut</span>
        </button>
      </div>
    </div>
  );
}
