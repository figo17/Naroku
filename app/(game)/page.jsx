'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useStudentProgress } from '@/lib/studentProgress';
import LockedSceneAlert from '@/components/game/LockedSceneAlert';

export default function GameMainMenu() {
  const [audioPlaying, setAudioPlaying] = useState(false);
  const { navigateGuarded, lockAlert, clearLockAlert } = useStudentProgress();

  return (
    <div className="relative w-screen h-screen bg-[#020b06] text-stone-100 flex flex-col items-center justify-center overflow-hidden select-none font-sans">
      {/* 
        CONTAINER 16:9 (1280x720)
        Menjamin koordinat hitbox transparan selalu 100% tepat presisi
        di atas tombol grafis pada gambar artwork di layar mana pun.
      */}
      <div className="relative w-full h-full max-w-[calc(100vh*16/9)] max-h-[calc(100vw*9/16)] aspect-[16/9] overflow-hidden shadow-2xl">
        {/* Background Artwork Halaman Utama (logo Rara Kuning & UNESA sudah menyatu di artwork) */}
        <Image
          src="/assets/backgrounds/landing-miwiti-dolanan.jpg"
          alt="Legenda Rara Kuning - Miwiti Dolanan"
          fill
          priority
          sizes="100vw"
          className="object-contain object-center"
        />

        {/* ========================================================
            TOP NAVBAR HITBOXES (Exact 16:9 Coordinates)
           ======================================================== */}
        {/* Logo / Brand -> Home */}
        <Link
          href="/"
          title="Legenda Rara Kuning"
          aria-label="Home"
          className="absolute left-[1.5%] top-[0.5%] w-[28.0%] h-[8.5%] rounded-md bg-transparent hover:bg-yellow-400/10 transition-all cursor-pointer z-30"
        />

        {/* Menu -> Beranda */}
        <button
          type="button"
          onClick={() => navigateGuarded('/beranda')}
          title="Menu Beranda"
          aria-label="Menu"
          className="absolute left-[34.8%] top-[1.5%] w-[6.2%] h-[6.5%] rounded-md bg-transparent hover:bg-yellow-400/15 hover:ring-1 hover:ring-yellow-300/40 transition-all cursor-pointer z-30"
        />

        {/* CP/TP -> Capaian lan Tujuan Pasinaon */}
        <Link
          href="/cptp"
          title="Capaian lan Tujuan Pasinaon (CP/TP)"
          aria-label="CP/TP"
          className="absolute left-[44.2%] top-[1.5%] w-[7.0%] h-[6.5%] rounded-md bg-transparent hover:bg-yellow-400/15 hover:ring-1 hover:ring-yellow-300/40 transition-all cursor-pointer z-30"
        />

        {/* Profil Murid -> /profile */}
        <button
          type="button"
          onClick={() => navigateGuarded('/profile')}
          title="Profil Murid"
          aria-label="Profil Murid"
          className="absolute left-[54.8%] top-[1.5%] w-[11.2%] h-[6.5%] rounded-md bg-transparent hover:bg-yellow-400/15 hover:ring-1 hover:ring-yellow-300/40 transition-all cursor-pointer z-30"
        />

        {/* Profil Pengembang -> /pengembang */}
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

        {/* ========================================================
            MAIN ACTION BUTTONS (TRANSPARENT HITBOXES)
           ======================================================== */}

        {/* 1. TOMBOL: LOGIN MINANGKA GURU */}
        <Link
          href="/login?role=guru"
          title="Login Minangka Guru"
          aria-label="Login Minangka Guru"
          className="absolute left-[14.8%] top-[66.0%] w-[33.6%] h-[15.2%] rounded-full bg-transparent hover:bg-yellow-400/10 hover:ring-2 hover:ring-yellow-300/70 hover:shadow-[0_0_20px_rgba(250,204,21,0.4)] active:scale-[0.98] transition-all duration-150 cursor-pointer z-20 flex items-center justify-center group"
        >
          <span className="sr-only">Login Minangka Guru</span>
        </Link>

        {/* 2. TOMBOL: LOGIN MINANGKA SISWA */}
        <Link
          href="/login?role=murid"
          title="Login Minangka Siswa"
          aria-label="Login Minangka Siswa"
          className="absolute left-[50.8%] top-[66.0%] w-[34.0%] h-[15.2%] rounded-full bg-transparent hover:bg-yellow-400/10 hover:ring-2 hover:ring-yellow-300/70 hover:shadow-[0_0_20px_rgba(250,204,21,0.4)] active:scale-[0.98] transition-all duration-150 cursor-pointer z-20 flex items-center justify-center group"
        >
          <span className="sr-only">Login Minangka Siswa</span>
        </Link>
      </div>

      {/* Petunjuk tampilan lanskap khusus layar portrait sempit */}
      <div className="absolute bottom-2 text-[10px] text-amber-200/60 sm:hidden pointer-events-none">
        💡 Putar piranti menyang posisi lanskap kanggo tampilan maksimal
      </div>

      <LockedSceneAlert alert={lockAlert} onClose={clearLockAlert} />
    </div>
  );
}
