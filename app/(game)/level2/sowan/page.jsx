'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import AnalogJoystick from '@/components/game/AnalogJoystick';

export default function Level2SowanResiPage() {
  const router = useRouter();
  const supabase = createClient();
  const navLockRef = useRef(false);

  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState(1);
  const [showDialogModal, setShowDialogModal] = useState(false);

  useEffect(() => {
    router.prefetch('/level2/mudhun');
    supabase.auth
      .getUser()
      .then(({ data: { user } }) => {
        if (!user) router.push('/login?role=murid');
      })
      .finally(() => setLoading(false));
  }, [router, supabase]);

  const goNextScene = useCallback(() => {
    if (step === 1) {
      setStep(2);
      return;
    }
    if (navLockRef.current) return;
    navLockRef.current = true;
    router.push('/level2/mudhun');
  }, [router, step]);

  const goPrevScene = useCallback(() => {
    if (step === 2) {
      setStep(1);
      return;
    }
    if (navLockRef.current) return;
    navLockRef.current = true;
    router.push('/level2/padhepokan');
  }, [router, step]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (showDialogModal) return;
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        goNextScene();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goNextScene, showDialogModal]);

  if (loading) {
    return (
      <div className="w-screen h-screen bg-[#120b05] flex flex-col items-center justify-center text-yellow-400 gap-3 font-sans select-none">
        <div className="w-10 h-10 border-4 border-yellow-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-amber-200">Mlebu menyang Padhepokan Resi Darmo...</p>
      </div>
    );
  }

  return (
    <div className="relative w-screen h-screen bg-[#120b05] text-stone-100 flex items-center justify-center overflow-hidden select-none font-sans">
      {/* Preload Step 2: Pacelathon Putri karo Resi Darmo */}
      <div className="hidden" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/assets/level2/screen_padhepokan_sowan_ngobrol.jpg" alt="" />
      </div>

      {/* Container 16:9 (1024 x 576) */}
      <div className="relative w-full h-full max-w-[calc(100vh*16/9)] max-h-[calc(100vw*9/16)] aspect-[16/9] overflow-hidden shadow-2xl">
        <Image
          src={
            step === 1
              ? '/assets/level2/screen_padhepokan_sowan.jpg'
              : '/assets/level2/screen_padhepokan_sowan_ngobrol.jpg'
          }
          alt={
            step === 1
              ? 'Sowan Resi Darmo ing Ngarep Lawang Padhepokan Gunung Wilis'
              : 'Pacelathon Putri Rara Kuning lan Rara Runting karo Resi Darmo ing Padhepokan'
          }
          fill
          priority
          sizes="100vw"
          className="object-contain object-center"
        />

        {step === 1 ? (
          <>
            {/* Top Navbar Hitboxes (Exact 16:9 Unified Coordinates) */}
            <Link
              href="/beranda"
              title="Rara Kuning – Bali menyang Beranda"
              className="absolute left-[1.5%] top-[0.5%] w-[28.0%] h-[8.5%] rounded-md bg-transparent hover:bg-yellow-400/10 cursor-pointer z-30"
            />
            <Link
              href="/beranda"
              title="Menu Beranda"
              className="absolute left-[33.0%] top-[1.5%] w-[6.2%] h-[6.5%] rounded-md bg-transparent hover:bg-yellow-400/10 cursor-pointer z-30"
            />
            <Link
              href="/cptp"
              title="Capaian lan Tujuan Pasinaon (CP/TP)"
              className="absolute left-[42.8%] top-[1.5%] w-[7.0%] h-[6.5%] rounded-md bg-transparent hover:bg-yellow-400/10 cursor-pointer z-30"
            />
            <Link
              href="/profile"
              title="Profil Murid"
              className="absolute left-[53.2%] top-[1.5%] w-[11.2%] h-[6.5%] rounded-md bg-transparent hover:bg-yellow-400/10 cursor-pointer z-30"
            />
            <Link
              href="/pengembang"
              title="Profil Pengembang"
              className="absolute left-[67.8%] top-[1.5%] w-[16.8%] h-[6.5%] rounded-md bg-transparent hover:bg-yellow-400/10 cursor-pointer z-30"
            />
            <button
              type="button"
              onClick={() => setShowDialogModal(true)}
              title="Waca Pacelathon"
              className="absolute left-[93.4%] top-[0.8%] w-[4.4%] h-[7.6%] rounded-full bg-transparent hover:bg-yellow-400/20 cursor-pointer z-30"
            >
              <span className="sr-only">Waca Pacelathon</span>
            </button>

            {/* Navigasi Pojok Kiri (ing ngisor banner emas) */}
            <div className="absolute top-[20%] left-4 z-40 flex items-center gap-2">
              <Link
                href="/level2/padhepokan"
                className="px-3 py-1.5 rounded-full bg-stone-950/85 hover:bg-stone-900 border border-yellow-500/50 text-yellow-300 text-[10px] sm:text-xs font-bold shadow-md"
              >
                ⬅ Ngarep Padhepokan
              </Link>
              <Link
                href="/peta"
                className="px-3 py-1.5 rounded-full bg-stone-950/85 hover:bg-stone-900 border border-yellow-500/50 text-yellow-300 text-[10px] sm:text-xs font-bold shadow-md"
              >
                🗺️ Peta
              </Link>
            </div>

            {/* Tombol Transparan: Banjur menyang Pacelathon ing Njero Padhepokan */}
            <button
              type="button"
              onClick={goNextScene}
              title="Banjur menyang Pacelathon karo Resi Darmo"
              aria-label="Banjur"
              className="absolute left-[80.4%] top-[82.4%] w-[16.4%] h-[9.2%] z-35 rounded-full bg-transparent hover:bg-yellow-400/20 hover:ring-2 hover:ring-yellow-300/80 active:scale-95 transition-all cursor-pointer"
            >
              <span className="sr-only">Banjur</span>
            </button>
          </>
        ) : (
          <>
            {/* Top Header Hitboxes Step 2 */}
            <Link
              href="/beranda"
              title="Rara Kuning – Bali menyang Beranda"
              className="absolute left-[1.5%] top-[0.5%] w-[28.0%] h-[9.0%] rounded-md bg-transparent hover:bg-yellow-400/10 cursor-pointer z-30"
            />
            <button
              type="button"
              onClick={() => setShowDialogModal(true)}
              title="Waca Pacelathon"
              className="absolute left-[84.0%] top-[0.8%] w-[4.4%] h-[8.2%] rounded-full bg-transparent hover:bg-yellow-400/20 cursor-pointer z-30"
            >
              <span className="sr-only">Waca Pacelathon</span>
            </button>
            <button
              type="button"
              aria-label="Toggle Audio"
              title="Pateni Swara"
              className="absolute left-[93.4%] top-[0.8%] w-[4.4%] h-[8.2%] rounded-full bg-transparent hover:bg-yellow-400/20 cursor-pointer z-30"
            >
              <span className="sr-only">Swara</span>
            </button>

            {/* Navigasi Pojok Kiri Step 2 (ing ngisor banner header) */}
            <div className="absolute top-[13%] left-4 z-40 flex items-center gap-2">
              <button
                type="button"
                onClick={goPrevScene}
                className="px-3 py-1.5 rounded-full bg-stone-950/85 hover:bg-stone-900 border border-yellow-500/50 text-yellow-300 text-[10px] sm:text-xs font-bold shadow-md cursor-pointer"
              >
                ⬅ Ngarep Lawang
              </button>
              <Link
                href="/peta"
                className="px-3 py-1.5 rounded-full bg-stone-950/85 hover:bg-stone-900 border border-yellow-500/50 text-yellow-300 text-[10px] sm:text-xs font-bold shadow-md"
              >
                🗺️ Peta
              </Link>
            </div>

            {/* Tombol Banjur menyang Lv 2 - Mudhun (Tantangan Gegodhongan Jamu) */}
            <button
              type="button"
              onClick={goNextScene}
              title="Banjur menyang Tantangan Gegodhongan Jamu"
              className="absolute right-5 bottom-5 z-35 px-6 py-2.5 rounded-full bg-gradient-to-r from-yellow-400 to-amber-500 hover:from-yellow-300 hover:to-amber-400 text-stone-950 font-black text-sm sm:text-base border-2 border-yellow-200 shadow-[0_0_20px_rgba(250,204,21,0.5)] active:scale-95 transition-all cursor-pointer flex items-center gap-2"
            >
              <span>▶</span> Banjur
            </button>
          </>
        )}

        {/* Kontroler Analog 360° */}
        <AnalogJoystick
          onChange={({ x, active }) => {
            if (!active) return;
            if (x > 0.72) goNextScene();
            else if (x < -0.72) goPrevScene();
          }}
        />
      </div>

      {/* Modal Transkrip Pacelathon Sowan Resi Darmo */}
      {showDialogModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/85 backdrop-blur-md font-sans">
          <div className="relative max-w-lg w-full bg-stone-900 border-2 border-yellow-500/85 rounded-2xl p-6 shadow-2xl text-stone-100 space-y-4">
            <h3 className="text-lg sm:text-xl font-serif font-black text-yellow-400 flex items-center gap-2">
              <span>🏯</span> Sowan Resi Darmo ing Padhepokan
            </h3>

            <div className="space-y-3 text-xs sm:text-sm font-serif leading-relaxed">
              <div className="p-3 rounded-xl bg-amber-950/45 border border-yellow-500/40 text-amber-100">
                <p className="font-bold text-yellow-300 mb-0.5">Putri Roro Kuning:</p>
                <p>
                  &ldquo;Resi, kula nyuwun tulung. Kula lan adhi kula dereng pikantuk tamba saking lelara iki. Kula kepingin sehat supados saged bali menyang kraton.&rdquo;
                </p>
              </div>

              <div className="p-3 rounded-xl bg-emerald-950/45 border border-emerald-500/40 text-emerald-100">
                <p className="font-bold text-emerald-300 mb-0.5">Dewi Kilisuci (Rara Runting):</p>
                <p>
                  &ldquo;Inggih resi. Lelara ingkang dipunsandhang kula kaliyan mbakyu menika sampun dangu. Kraos benter, gondhok, ugi lelara kuning.&rdquo;
                </p>
              </div>

              <div className="p-3 rounded-xl bg-stone-950/80 border border-amber-400/50 text-stone-200">
                <p className="font-bold text-amber-300 mb-0.5">Resi Darmo:</p>
                <p>
                  &ldquo;Putri Rara Kuning lan Putri Rara Runting. Adhedhasar ilmu sing tak duweni aku bisa ngewenehi tamba saka lelaramu. Nanging kudu sabar lan tetep singgah ing padhepokan iki kanggo ngresiki awak lan batin.&rdquo;
                </p>
              </div>
            </div>

            <div className="flex justify-between items-center pt-2">
              <button
                type="button"
                onClick={() => setShowDialogModal(false)}
                className="px-4 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 border border-stone-600 text-stone-300 font-bold text-xs cursor-pointer"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={goNextScene}
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-yellow-500 to-amber-500 hover:from-yellow-400 hover:to-amber-400 text-stone-950 font-black text-xs shadow-lg cursor-pointer"
              >
                Banjur menyang Tantangan Jamu →
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
