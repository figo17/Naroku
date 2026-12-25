'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useStudentProgress, ALL_GAME_SCENES } from '@/lib/studentProgress';
import LockedSceneAlert from '@/components/game/LockedSceneAlert';

export default function PetaPetualanganPage() {
  const router = useRouter();
  const supabase = createClient();
  const { progress, navigateGuarded, lockAlert, clearLockAlert } = useStudentProgress();
  const [studentProfile, setStudentProfile] = useState(null);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [hoveredLevel, setHoveredLevel] = useState(null);
  const [isLevel1Done, setIsLevel1Done] = useState(false);
  const [isLevel2Done, setIsLevel2Done] = useState(false);
  const [showSceneJumper, setShowSceneJumper] = useState(false);

  useEffect(() => {
    async function checkAuth() {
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

      // Check Level 1 & Level 2 completion for current student
      const [{ data: essayData }, { data: lv2OriData }, { data: lv3NulisData }] = await Promise.all([
        supabase
          .from('level1_essay_answers')
          .select('tokoh1_answer, tokoh2_answer, tokoh3_answer, tokoh4_answer')
          .eq('user_id', user.id)
          .maybeSingle(),
        supabase
          .from('level2_orientasi_results')
          .select('completed_missions')
          .eq('user_id', user.id)
          .maybeSingle(),
        supabase
          .from('level3_nulis_answers')
          .select('narasi')
          .eq('user_id', user.id)
          .maybeSingle(),
      ]);

      const allLv1Done = Boolean(
        essayData?.tokoh1_answer?.trim() &&
        essayData?.tokoh2_answer?.trim() &&
        essayData?.tokoh3_answer?.trim() &&
        essayData?.tokoh4_answer?.trim()
      );
      setIsLevel1Done(allLv1Done);

      const missions = Array.isArray(lv2OriData?.completed_missions)
        ? lv2OriData.completed_missions
        : [];
      const allLv2Done =
        allLv1Done && (missions.includes('pungkasan') || Boolean(lv3NulisData?.narasi?.trim()));
      setIsLevel2Done(allLv2Done);
    }

    checkAuth();
  }, [router, supabase]);

  return (
    <div className="relative w-screen h-screen bg-[#04120a] text-stone-100 flex items-center justify-center overflow-hidden select-none font-sans">
      {/* 
        CONTAINER 16:9
        Menjamin koordinat hitbox transparan selalu 100% tepat presisi
        di atas tombol grafis pada gambar peta di layar mana pun (HP, tablet, laptop, PC).
      */}
      <div className="relative w-full h-full max-w-[calc(100vh*16/9)] max-h-[calc(100vw*9/16)] aspect-[16/9] overflow-hidden shadow-2xl">
        {/* Background Artwork Peta Petualangan (logo Rara Kuning & UNESA sudah menyatu di artwork) */}
        <Image
          src="/assets/backgrounds/peta-petualangan.jpg"
          alt="Peta Petualangan Alur Crita Rara Kuning"
          fill
          priority
          sizes="100vw"
          className="object-contain object-center"
        />

        {/* ========================================================
            TOP NAVBAR HITBOXES (Exact 16:9 Coordinates)
           ======================================================== */}
        {/* Hitbox: Logo Rara Kuning -> Beranda */}
        <Link
          href="/beranda"
          title="Rara Kuning – Bali menyang Beranda"
          aria-label="Logo Beranda"
          className="absolute left-[1.5%] top-[0.5%] w-[28.0%] h-[8.5%] rounded-md bg-transparent hover:bg-yellow-400/10 cursor-pointer z-30"
        />

        {/* Hitbox: Menu -> Beranda */}
        <Link
          href="/beranda"
          title="Bali menyang Beranda"
          aria-label="Menu Beranda"
          className="absolute left-[34.8%] top-[1.5%] w-[6.2%] h-[6.5%] rounded-md bg-transparent hover:bg-yellow-400/10 hover:ring-1 hover:ring-yellow-300/40 transition-all cursor-pointer z-30"
        />

        {/* Hitbox: CP/TP -> Capaian & Tujuan Pasinaon */}
        <Link
          href="/cptp"
          title="Bukak Capaian lan Tujuan Pasinaon (CP/TP)"
          aria-label="CP/TP"
          className="absolute left-[44.2%] top-[1.5%] w-[7.0%] h-[6.5%] rounded-md bg-transparent hover:bg-yellow-400/10 hover:ring-1 hover:ring-yellow-300/40 transition-all cursor-pointer z-30"
        />

        {/* Hitbox: Profil Murid -> /profile */}
        <button
          type="button"
          onClick={() => navigateGuarded('/profile')}
          title="Profil Murid"
          aria-label="Profil Murid"
          className="absolute left-[54.8%] top-[1.5%] w-[11.2%] h-[6.5%] rounded-md bg-transparent hover:bg-yellow-400/10 hover:ring-1 hover:ring-yellow-300/40 transition-all cursor-pointer z-30"
        />

        {/* Hitbox: Profil Pengembang -> /pengembang */}
        <Link
          href="/pengembang"
          title="Profil Pengembang"
          aria-label="Profil Pengembang"
          className="absolute left-[69.0%] top-[1.5%] w-[16.8%] h-[6.5%] rounded-md bg-transparent hover:bg-yellow-400/10 hover:ring-1 hover:ring-yellow-300/40 transition-all cursor-pointer z-30"
        />

        {/* Hitbox: Speaker / Audio Toggle */}
        <button
          type="button"
          onClick={() => setAudioPlaying((prev) => !prev)}
          title={audioPlaying ? 'Pateni Swara' : 'Uripake Swara'}
          aria-label="Toggle Audio"
          className="absolute left-[93.4%] top-[0.8%] w-[4.4%] h-[7.6%] rounded-full bg-transparent hover:bg-yellow-400/20 hover:ring-2 hover:ring-yellow-300/50 transition-all cursor-pointer z-30 flex items-center justify-center"
        >
          {audioPlaying && (
            <span className="w-2.5 h-2.5 rounded-full bg-yellow-400 animate-ping opacity-75" />
          )}
        </button>

        {/* ========================================================
            LEVEL 1-3 TRANSPARENT HITBOXES (Exact 16:9 Coordinates)
           ======================================================== */}

        {/* ---------------- LEVEL 1: JEJERE PARAGA ---------------- */}
        <Link
          href="/level1"
          onMouseEnter={() => setHoveredLevel(1)}
          onMouseLeave={() => setHoveredLevel(null)}
          title="Level 1: Jejere Paraga"
          aria-label="Level 1 Jejere Paraga"
          className="group absolute left-[11.8%] top-[27.0%] w-[20.6%] h-[33.5%] rounded-3xl bg-transparent hover:bg-yellow-400/10 hover:ring-2 hover:ring-yellow-400/60 hover:shadow-[0_0_25px_rgba(250,204,21,0.5)] active:scale-95 transition-all duration-200 cursor-pointer z-20 flex flex-col items-center justify-end pb-1"
        >
          {/* Tooltip Indikator Level 1 */}
          <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none mb-1 px-3 py-1 bg-black/85 border border-yellow-400/80 rounded-full text-yellow-300 text-[10px] sm:text-xs font-bold tracking-wide shadow-lg flex items-center gap-1.5 whitespace-nowrap">
            <span>▶</span> Miwiti Level 1 (Jejere Paraga)
          </div>
        </Link>

        {/* ---------------- LEVEL 2: CENGKRONGAN CRITA ---------------- */}
        <button
          type="button"
          onClick={() => navigateGuarded('/level2')}
          onMouseEnter={() => setHoveredLevel(2)}
          onMouseLeave={() => setHoveredLevel(null)}
          title={
            progress?.isLevel1Done || isLevel1Done || progress?.isStaff || progress?.unlockAll
              ? 'Level 2: Cengkrongan Crita (Balungan Cerita)'
              : 'Level 2 Isih Digembok – Rampungake Level 1 dhisik!'
          }
          aria-label="Level 2 Cengkrongan Crita"
          className="group absolute left-[39.4%] top-[33.0%] w-[21.0%] h-[31.0%] rounded-3xl bg-transparent hover:bg-yellow-400/10 hover:ring-2 hover:ring-yellow-400/60 hover:shadow-[0_0_25px_rgba(250,204,21,0.5)] active:scale-95 transition-all duration-200 cursor-pointer z-20 flex flex-col items-center justify-end pb-1"
        >
          <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none mb-1 px-3 py-1 bg-black/85 border border-yellow-400/80 rounded-full text-yellow-300 text-[10px] sm:text-xs font-bold tracking-wide shadow-lg flex items-center gap-1.5 whitespace-nowrap">
            <span>
              {progress?.isLevel1Done || isLevel1Done || progress?.isStaff || progress?.unlockAll
                ? '▶ Miwiti Level 2'
                : '🔒 Level 2 (Isih Digembok)'}
            </span>
          </div>
        </button>

        {/* ---------------- LEVEL 3: NULIS ---------------- */}
        <button
          type="button"
          onClick={() => navigateGuarded('/level3')}
          onMouseEnter={() => setHoveredLevel(3)}
          onMouseLeave={() => setHoveredLevel(null)}
          title={
            progress?.isLevel2Done || isLevel2Done || progress?.isStaff || progress?.unlockAll
              ? 'Level 3: Nulis Crita'
              : 'Level 3 Isih Digembok – Rampungake Level 1 & 2 dhisik!'
          }
          aria-label="Level 3 Nulis Crita"
          className="group absolute left-[68.8%] top-[34.0%] w-[21.0%] h-[28.0%] rounded-3xl bg-transparent hover:bg-yellow-400/10 hover:ring-2 hover:ring-yellow-400/60 hover:shadow-[0_0_25px_rgba(250,204,21,0.5)] active:scale-95 transition-all duration-200 cursor-pointer z-20 flex flex-col items-center justify-end pb-1"
        >
          <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none mb-1 px-3 py-1 bg-black/85 border border-yellow-400/80 rounded-full text-yellow-300 text-[10px] sm:text-xs font-bold tracking-wide shadow-lg flex items-center gap-1.5 whitespace-nowrap">
            <span>
              {progress?.isLevel2Done || isLevel2Done || progress?.isStaff || progress?.unlockAll
                ? '▶ Miwiti Level 3'
                : '🔒 Level 3 (Isih Digembok)'}
            </span>
          </div>
        </button>

        {/* Floating Quick Action Nav di Pojok Bawah */}
        <div className="absolute bottom-2.5 left-4 right-4 z-30 flex items-center justify-between pointer-events-none gap-2">
          <Link
            href="/beranda"
            className="pointer-events-auto flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/75 hover:bg-black/90 border border-yellow-500/60 text-yellow-300 text-[11px] sm:text-xs font-bold backdrop-blur-md shadow-md active:scale-95 transition-all"
          >
            <span>⬅</span> Bali menyang Beranda
          </Link>

          {(progress?.unlockAll || progress?.isStaff) && (
            <button
              type="button"
              onClick={() => setShowSceneJumper(true)}
              className="pointer-events-auto flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-950/90 hover:bg-emerald-900 border border-yellow-400/80 text-yellow-300 text-[11px] sm:text-xs font-extrabold backdrop-blur-md shadow-lg cursor-pointer active:scale-95 transition-all"
            >
              <span>🔓</span> Loncat Scene (Mode Bebas)
            </button>
          )}

          {studentProfile && (
            <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-950/80 border border-emerald-700/60 text-emerald-200 text-[11px] backdrop-blur-sm shadow">
              <span>👤</span>
              <span className="font-semibold text-yellow-300">{studentProfile.nama_lengkap}</span>
            </div>
          )}

          <Link
            href="/cptp"
            className="pointer-events-auto flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/75 hover:bg-black/90 border border-emerald-500/60 text-emerald-300 text-[11px] sm:text-xs font-bold backdrop-blur-md shadow-md active:scale-95 transition-all"
          >
            <span>📖</span> Capaian Pasinaon
          </Link>
        </div>

        {/* Modal Loncat Scene (aktif nalika Gembok Dibuka saka Dashboard Guru) */}
        {showSceneJumper && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <div className="w-full max-w-2xl max-h-[85vh] flex flex-col bg-stone-900 border-2 border-yellow-500/80 rounded-2xl p-5 shadow-2xl">
              <div className="flex items-center justify-between border-b border-stone-800 pb-3 mb-3">
                <div>
                  <h3 className="font-serif font-black text-yellow-400 text-base sm:text-lg">
                    🔓 Akses Bebas Kabeh Level &amp; Scene
                  </h3>
                  <p className="text-[11px] text-emerald-300/80">
                    Pilih scene endi wae kanggo langsung mriksa alur, sprite, lan bubble pacelathon.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowSceneJumper(false)}
                  className="px-3 py-1 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-bold cursor-pointer"
                >
                  ✕ Tutup
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 overflow-y-auto pr-1">
                {ALL_GAME_SCENES.map((sc) => (
                  <Link
                    key={sc.href}
                    href={sc.href}
                    className="px-3 py-2 rounded-xl bg-stone-950/90 hover:bg-emerald-950 border border-emerald-700/60 hover:border-yellow-400 text-xs font-bold text-stone-100 hover:text-yellow-300 transition flex items-center justify-between gap-1"
                  >
                    <span className="truncate">{sc.label}</span>
                    <span className="text-yellow-400 text-[10px]">➜</span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Alert level terkunci */}
        <LockedSceneAlert alert={lockAlert} onClose={clearLockAlert} />
      </div>
    </div>
  );
}
