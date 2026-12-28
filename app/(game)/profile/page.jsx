'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

/**
 * Halaman Profil Murid (16:9)
 * Menampilkan background baru dengan 3 textbox transparan (Nama, NIM/NIS, Kelas)
 * yang terhubung ke data asli murid dari Supabase.
 */
export default function StudentProfilePage() {
  const router = useRouter();
  const [nama, setNama] = useState('');
  const [nim, setNim] = useState('');
  const [kelas, setKelas] = useState('');
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const supabase = createClient();
        const {
          data: { user },
          error: userErr,
        } = await supabase.auth.getUser();

        if (userErr || !user) {
          router.push('/login');
          return;
        }

        const { data: prof } = await supabase
          .from('profiles')
          .select('nama_lengkap, nomor_induk, class_id')
          .eq('id', user.id)
          .maybeSingle();

        setNama(prof?.nama_lengkap || user.email?.split('@')[0] || 'Murid');
        setNim(prof?.nomor_induk || '-');

        if (prof?.class_id) {
          const { data: cls } = await supabase
            .from('classes')
            .select('nama_kelas, class_code')
            .eq('id', prof.class_id)
            .maybeSingle();
          if (cls) {
            setKelas(cls.nama_kelas || '-');
          } else {
            setKelas('Durung nggabung');
          }
        } else {
          setKelas('Durung nggabung');
        }
      } catch (err) {
        console.error('Error loading profile:', err);
      } finally {
        setIsLoading(false);
      }
    }

    loadData();
  }, [router]);

  if (isLoading) {
    return (
      <div className="w-screen h-screen bg-[#02120a] flex flex-col items-center justify-center text-yellow-400 gap-3 font-sans select-none">
        <div className="w-10 h-10 border-4 border-yellow-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-amber-200">Mbukak Profil Murid...</p>
      </div>
    );
  }

  return (
    <div className="relative w-screen h-screen bg-[#02120a] text-stone-100 flex items-center justify-center overflow-hidden select-none font-sans">
      <div
        className="relative w-full h-full max-w-[calc(100vh*16/9)] max-h-[calc(100vw*9/16)] aspect-[16/9] overflow-hidden shadow-2xl"
        style={{ containerType: 'size' }}
      >
        <Image
          src="/assets/screen_profil_murid.jpg"
          alt="Profil Murid"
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

        {/* 3 Textbox Transparan: Nama, NIM, Kelas */}
        <input
          type="text"
          readOnly
          value={nama}
          aria-label="Nama Murid"
          className="absolute left-[46.2%] top-[41.2%] w-[29.2%] h-[6.6%] bg-transparent text-[#241404] font-serif font-bold px-2 border-none outline-none focus:outline-none focus:ring-0 select-text z-20"
          style={{ fontSize: '3.0cqh' }}
        />
        <input
          type="text"
          readOnly
          value={nim}
          aria-label="NIM atau NIS"
          className="absolute left-[46.2%] top-[52.0%] w-[29.2%] h-[6.6%] bg-transparent text-[#241404] font-serif font-bold px-2 border-none outline-none focus:outline-none focus:ring-0 select-text z-20"
          style={{ fontSize: '3.0cqh' }}
        />
        <input
          type="text"
          readOnly
          value={kelas}
          aria-label="Kelas"
          className="absolute left-[46.2%] top-[63.0%] w-[29.2%] h-[6.6%] bg-transparent text-[#241404] font-serif font-bold px-2 border-none outline-none focus:outline-none focus:ring-0 select-text z-20"
          style={{ fontSize: '3.0cqh' }}
        />

        {/* Tombol Bali Cilik */}
        <Link
          href="/peta"
          className="absolute right-[3.0%] bottom-[3.6%] z-30 px-4 py-1.5 rounded-full bg-stone-950/85 hover:bg-stone-900 border border-yellow-500/60 text-yellow-300 text-xs font-bold shadow-lg"
        >
          ⬅ Bali menyang Peta
        </Link>
      </div>
    </div>
  );
}
