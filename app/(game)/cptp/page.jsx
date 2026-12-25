'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useStudentProgress } from '@/lib/studentProgress';
import LockedSceneAlert from '@/components/game/LockedSceneAlert';

export default function CpTpPage() {
  const [audioPlaying, setAudioPlaying] = useState(false);
  const { navigateGuarded, lockAlert, clearLockAlert } = useStudentProgress();

  return (
    <div className="relative w-screen h-screen bg-[#020b06] text-stone-100 flex items-center justify-center overflow-hidden select-none font-sans">
      <div className="relative w-full h-full max-w-[calc(100vh*16/9)] max-h-[calc(100vw*9/16)] aspect-[16/9] overflow-hidden shadow-2xl">
        {/* Background Artwork CP/TP 16:9 */}
        <Image
          src="/assets/backgrounds/cptp-screen.jpg"
          alt="Capaian lan Tujuan Pasinaon (CP/TP)"
          fill
          priority
          sizes="100vw"
          className="object-contain object-center"
        />

        {/* ===== TOP NAVBAR HITBOXES (Exact 16:9 Coordinates) ===== */}
        <Link
          href="/beranda"
          title="Rara Kuning – Bali menyang Beranda"
          aria-label="Logo Beranda"
          className="absolute left-[1.5%] top-[0.5%] w-[28.0%] h-[8.5%] rounded-md bg-transparent hover:bg-yellow-400/10 cursor-pointer z-30"
        />
        <button
          type="button"
          onClick={() => navigateGuarded('/beranda')}
          title="Menu Beranda"
          aria-label="Menu"
          className="absolute left-[34.8%] top-[1.5%] w-[6.2%] h-[6.5%] rounded-md bg-transparent hover:bg-yellow-400/15 hover:ring-1 hover:ring-yellow-300/40 transition-all cursor-pointer z-30"
        />
        <Link
          href="/cptp"
          title="Capaian lan Tujuan Pasinaon (CP/TP)"
          aria-label="CP/TP"
          className="absolute left-[44.2%] top-[1.5%] w-[7.0%] h-[6.5%] rounded-md bg-transparent hover:bg-yellow-400/15 hover:ring-1 hover:ring-yellow-300/40 transition-all cursor-pointer z-30"
        />
        <button
          type="button"
          onClick={() => navigateGuarded('/profile')}
          title="Profil Murid"
          aria-label="Profil Murid"
          className="absolute left-[54.8%] top-[1.5%] w-[11.2%] h-[6.5%] rounded-md bg-transparent hover:bg-yellow-400/15 hover:ring-1 hover:ring-yellow-300/40 transition-all cursor-pointer z-30"
        />
        <Link
          href="/pengembang"
          title="Profil Pengembang"
          aria-label="Profil Pengembang"
          className="absolute left-[69.0%] top-[1.5%] w-[16.8%] h-[6.5%] rounded-md bg-transparent hover:bg-yellow-400/15 hover:ring-1 hover:ring-yellow-300/40 transition-all cursor-pointer z-30"
        />

        {/* Audio / Speaker Toggle */}
        <button
          type="button"
          onClick={() => setAudioPlaying((prev) => !prev)}
          title={audioPlaying ? 'Pateni Swara' : 'Uripake Swara'}
          aria-label="Toggle Audio"
          className="absolute left-[93.4%] top-[0.8%] w-[4.4%] h-[7.6%] rounded-full bg-transparent hover:bg-yellow-400/20 hover:ring-1 hover:ring-yellow-300/50 transition-all cursor-pointer z-30 flex items-center justify-center"
        >
          {audioPlaying && (
            <span className="w-2.5 h-2.5 rounded-full bg-yellow-400 animate-ping opacity-75" />
          )}
        </button>

        {/* Tombol ← Bali menyang Beranda */}
        <Link
          href="/beranda"
          title="Bali menyang Beranda"
          aria-label="Bali"
          className="absolute left-[81.6%] top-[24.2%] w-[11.2%] h-[8.8%] rounded-full bg-transparent hover:bg-yellow-300/20 hover:ring-2 hover:ring-yellow-300/80 active:scale-95 transition-all cursor-pointer z-20"
        >
          <span className="sr-only">Bali menyang Beranda</span>
        </Link>
      </div>

      <LockedSceneAlert alert={lockAlert} onClose={clearLockAlert} />
    </div>
  );
}
