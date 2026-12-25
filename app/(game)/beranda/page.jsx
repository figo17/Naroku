'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useStudentProgress } from '@/lib/studentProgress';
import LockedSceneAlert from '@/components/game/LockedSceneAlert';
import SceneLogo, { UnesaLogo } from '@/components/game/SceneLogo';

export default function StudentHomePage() {
  const router = useRouter();
  const supabase = createClient();
  const { progress, navigateGuarded, lockAlert, clearLockAlert } = useStudentProgress();

  const [studentProfile, setStudentProfile] = useState(null);
  const [audioPlaying, setAudioPlaying] = useState(false);

  useEffect(() => {
    async function loadUser() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        router.push('/login?role=murid');
        return;
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      if (profile) {
        setStudentProfile(profile);
      }
    }

    loadUser();
  }, [router, supabase]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/login');
  };

  const displayName = studentProfile?.nama_lengkap || progress?.profile?.nama_lengkap;
  const displayNis = studentProfile?.nomor_induk || progress?.profile?.nomor_induk;

  return (
    <div className="relative w-screen h-screen bg-[#03150c] text-stone-100 flex flex-col items-center justify-between overflow-hidden select-none font-sans">
      {/* Ambient Blurred Backdrop */}
      <Image
        src="/assets/backgrounds/student-home-hero.jpg"
        alt=""
        fill
        priority
        sizes="100vw"
        className="object-cover object-center blur-xl scale-110 opacity-45 pointer-events-none"
      />

      {/* Compact Top Status Bar (Outside artwork so painted navbar stays unobstructed) */}
      <header className="relative z-20 w-full px-4 sm:px-6 py-1 bg-[#021009]/90 border-b border-emerald-900/60 backdrop-blur-md flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 text-xs">
          <SceneLogo variant="inline" className="[&_img]:w-9 sm:[&_img]:w-11" />
          <span className="text-yellow-400 font-serif font-black tracking-wide">
            Naroku Adventure
          </span>
          <span className="hidden sm:inline text-emerald-500">•</span>
          <span className="hidden sm:inline text-emerald-300/80 text-[11px]">
            Beranda Murid
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          {displayName && (
            <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-950/90 border border-emerald-700/70 text-[11px]">
              <span className="font-bold text-yellow-300">👤 {displayName}</span>
              {displayNis && (
                <span className="hidden sm:inline text-emerald-300">({displayNis})</span>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={handleLogout}
            className="px-2.5 py-1 rounded-md bg-red-950/80 hover:bg-red-900 border border-red-700/80 text-red-200 text-[11px] font-bold transition-all cursor-pointer"
            title="Metu"
          >
            Metu
          </button>
          <UnesaLogo variant="inline" className="[&_img]:w-6 sm:[&_img]:w-7" />
        </div>
      </header>

      {/* Main Artwork Container Presisi 16:9 */}
      <main className="relative z-10 flex-1 w-full flex items-center justify-center px-2 py-1 overflow-hidden">
        <div
          className="relative w-full h-full max-w-[calc((100vh-84px)*16/9)] max-h-[calc(100vw*9/16)] aspect-[16/9] overflow-hidden shadow-2xl rounded-lg"
        >
          <Image
            src="/assets/backgrounds/student-home-hero.jpg"
            alt="Latar Belakang Legenda Rara Kuning"
            fill
            priority
            sizes="100vw"
            className="object-contain object-center"
          />

          {/* ===== TOP NAVBAR HITBOXES (Exact 16:9 Coordinates) ===== */}
          <Link
            href="/beranda"
            title="Beranda"
            aria-label="Logo Beranda"
            className="absolute left-[1.5%] top-[0.5%] w-[28.0%] h-[8.5%] rounded-md bg-transparent hover:bg-yellow-400/10 cursor-pointer z-30"
          />
          <Link
            href="/beranda"
            title="Menu Beranda"
            className="absolute left-[34.8%] top-[1.5%] w-[6.2%] h-[6.5%] rounded-md bg-transparent hover:bg-yellow-400/15 cursor-pointer z-30"
          />
          <Link
            href="/cptp"
            title="CP/TP"
            className="absolute left-[44.2%] top-[1.5%] w-[7.0%] h-[6.5%] rounded-md bg-transparent hover:bg-yellow-400/15 cursor-pointer z-30"
          />
          <Link
            href="/profile"
            title="Profil Murid"
            className="absolute left-[54.8%] top-[1.5%] w-[11.2%] h-[6.5%] rounded-md bg-transparent hover:bg-yellow-400/15 cursor-pointer z-30"
          />
          <Link
            href="/pengembang"
            title="Profil Pengembang"
            className="absolute left-[69.0%] top-[1.5%] w-[16.8%] h-[6.5%] rounded-md bg-transparent hover:bg-yellow-400/15 cursor-pointer z-30"
          />

          {/* Audio Toggle */}
          <button
            type="button"
            onClick={() => setAudioPlaying(!audioPlaying)}
            className="absolute left-[93.4%] top-[0.8%] w-[4.4%] h-[7.6%] rounded-full bg-transparent hover:bg-yellow-400/20 cursor-pointer z-30 flex items-center justify-center"
            title={audioPlaying ? 'Pateni Swara' : 'Uripake Swara'}
          >
            {audioPlaying && (
              <span className="w-2 h-2 rounded-full bg-yellow-400 animate-ping" />
            )}
            <span className="sr-only">Swara</span>
          </button>

          {/* ===== MAIN BUTTON HITBOXES (Exact 16:9 Coordinates) ===== */}
          <Link
            href="/peta"
            aria-label="Miwiti Dolanan"
            title="Miwiti Dolanan menyang Peta Petualangan"
            className="absolute left-[14.5%] top-[64.0%] w-[35.3%] h-[12.6%] rounded-2xl bg-transparent hover:bg-yellow-300/15 hover:ring-2 hover:ring-yellow-300/75 active:scale-[0.98] transition-all duration-150 cursor-pointer z-25"
          />
          <Link
            href="/cptp"
            aria-label="CP Lan Ancas Pasinaon"
            title="CP Lan Ancas Pasinaon"
            className="absolute left-[50.3%] top-[64.0%] w-[35.2%] h-[12.6%] rounded-2xl bg-transparent hover:bg-emerald-300/15 hover:ring-2 hover:ring-yellow-300/75 active:scale-[0.98] transition-all duration-150 cursor-pointer z-25"
          />
        </div>
      </main>

      {/* Compact Bottom Shortcuts + Footer */}
      <footer className="relative z-20 w-full px-4 py-1.5 bg-[#021009]/90 border-t border-emerald-950 flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex flex-wrap items-center justify-center gap-3 font-semibold text-emerald-200/90 mx-auto sm:mx-0">
          <Link href="/profile" className="hover:text-yellow-400 flex items-center gap-1 transition-colors">
            <span>👤</span> Profil Murid
          </Link>
          <span className="text-emerald-700">•</span>
          <Link href="/cptp" className="hover:text-yellow-400 flex items-center gap-1 transition-colors">
            <span>📖</span> Capaian Pasinaon (CP/TP)
          </Link>
          <span className="text-emerald-700">•</span>
          <Link href="/pengembang" className="hover:text-yellow-400 flex items-center gap-1 transition-colors">
            <span>👩‍💻</span> Profil Pengembang
          </Link>
        </div>

        <span className="hidden md:inline text-emerald-400/70">
          Naroku Adventure • Media Pasinaon Basa Jawa Legenda Grojogan Rara Kuning
        </span>
      </footer>

      <LockedSceneAlert alert={lockAlert} onClose={clearLockAlert} />
    </div>
  );
}
