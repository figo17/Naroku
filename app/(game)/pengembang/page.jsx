'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';

const DEFAULT_DEV = {
  nama: 'Melani Widyah Dwi Nurreira',
  nim: '23020114056',
  prodi: 'Pendidikan Bahasa dan Sastra Jawa',
  fakultas: 'Fakultas Bahasa dan Seni',
  universitas: 'Universitas Negeri Surabaya',
  deskripsi:
    'Game RARA KUNING iki dikembangake minangka media pasinaon kang nyengkuyung katrampilan nulis narasi crita Legenda kanthi ngangkat legenda lokal Air Terjun Rara Kuning ing Gunung Wilis, Nganjuk.',
};

export default function ProfilPengembangPage() {
  const router = useRouter();
  const [audioPlaying, setAudioPlaying] = useState(false);

  useEffect(() => {
    router.prefetch('/peta');
    router.prefetch('/beranda');
  }, [router]);

  const rows = [
    { key: 'nama', label: 'Nama', top: '28.5%' },
    { key: 'nim', label: 'NIM', top: '35.8%' },
    { key: 'prodi', label: 'Program Studi', top: '43.0%' },
    { key: 'fakultas', label: 'Fakultas', top: '50.2%' },
    { key: 'universitas', label: 'Universitas', top: '57.5%' },
  ];

  return (
    <div className="relative w-screen h-screen bg-[#02120a] text-stone-100 flex items-center justify-center overflow-hidden select-none font-sans">
      <div
        className="relative w-full h-full max-w-[calc(100vh*16/9)] max-h-[calc(100vw*9/16)] aspect-[16/9] overflow-hidden shadow-2xl"
        style={{ containerType: 'size' }}
      >
        <Image
          src="/assets/materi/slide-6-profil-pengembang.jpg"
          alt="Profil Pengembang Game Rara Kuning – Melani Widyah Dwi Nurreira"
          fill
          priority
          sizes="100vw"
          className="object-contain object-center"
        />

        {/* Top Navbar Hitboxes (Unified 16:9 Header) */}
        <Link href="/beranda" title="Rara Kuning - Beranda" className="absolute left-[1.5%] top-[0.5%] w-[28.0%] h-[8.5%] rounded-md bg-transparent hover:bg-yellow-400/10 cursor-pointer z-30" />
        <Link href="/beranda" title="Menu" className="absolute left-[33.0%] top-[1.5%] w-[6.2%] h-[6.5%] rounded-md bg-transparent hover:bg-yellow-400/15 cursor-pointer z-30" />
        <Link href="/cptp" title="CP/TP" className="absolute left-[42.8%] top-[1.5%] w-[7.0%] h-[6.5%] rounded-md bg-transparent hover:bg-yellow-400/15 cursor-pointer z-30" />
        <Link href="/profile" title="Profil Murid" className="absolute left-[53.2%] top-[1.5%] w-[11.2%] h-[6.5%] rounded-md bg-transparent hover:bg-yellow-400/15 cursor-pointer z-30" />
        <Link href="/pengembang" title="Profil Pengembang" className="absolute left-[67.8%] top-[1.5%] w-[16.8%] h-[6.5%] rounded-md bg-transparent hover:bg-yellow-400/15 cursor-pointer z-30" />
        <button
          type="button"
          onClick={() => setAudioPlaying((p) => !p)}
          title={audioPlaying ? 'Pateni Swara' : 'Uripake Swara'}
          className="absolute left-[93.4%] top-[0.8%] w-[4.4%] h-[7.6%] rounded-full bg-transparent hover:bg-yellow-400/20 cursor-pointer z-30 flex items-center justify-center"
        >
          {audioPlaying && <span className="w-2.5 h-2.5 rounded-full bg-yellow-400 animate-ping" />}
        </button>

        {/* 5 Textbox Transparan Profil Pengembang */}
        {rows.map((r) => (
          <input
            key={r.key}
            type="text"
            readOnly
            value={`:  ${DEFAULT_DEV[r.key]}`}
            aria-label={r.label}
            style={{ top: r.top, fontSize: '2.5cqh' }}
            className="absolute left-[55.6%] w-[32.0%] h-[4.8%] bg-transparent text-amber-50 font-sans font-semibold px-1 border-none outline-none focus:outline-none focus:ring-0 select-text z-20"
          />
        ))}

        {/* Textbox Transparan Deskripsi Bawah */}
        <textarea
          readOnly
          value={DEFAULT_DEV.deskripsi}
          aria-label="Deskripsi Game"
          className="absolute left-[24.8%] top-[71.0%] w-[50.4%] h-[15.2%] bg-transparent text-amber-50 font-sans font-medium text-center leading-snug px-2 py-1 border-none outline-none focus:outline-none focus:ring-0 resize-none overflow-hidden select-text z-20"
          style={{ fontSize: '2.35cqh' }}
        />

        {/* Tombol Bali Cilik */}
        <Link
          href="/beranda"
          className="absolute right-[3.0%] bottom-[3.6%] z-30 px-4 py-1.5 rounded-full bg-stone-950/85 hover:bg-stone-900 border border-yellow-500/60 text-yellow-300 text-xs font-bold shadow-lg"
        >
          ⬅ Beranda
        </Link>
      </div>
    </div>
  );
}
