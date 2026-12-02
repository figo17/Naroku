'use client';

import React from 'react';
import Image from 'next/image';

/**
 * Logo Legenda Rara Kuning (kiri atas) & Logo UNESA (kanan atas).
 * - Preset scene topbar: pas menutup ikon lingkaran segitiga/daun di kiri atas
 *   sekaligus menaruh logo UNESA transparan di ruang kosong bilah header sebelah kanan.
 * - `topLeft`: logo Rara Kuning mengambang di pojok kiri atas halaman tanpa bilah header.
 * - `inline`: logo sebaris untuk header / samping tombol navigasi.
 */
const SCENE_PRESETS = {
  landing: { cx: '7.86%', cy: '5.12%', maskW: '3.4%', logoW: '6.4%' },
  studentHome: { cx: '8.20%', cy: '5.45%', maskW: '3.5%', logoW: '6.4%' },
  materiSlide: { cx: '7.88%', cy: '6.05%', maskW: '3.3%', logoW: '6.1%' },
  pengembang: { cx: '4.83%', cy: '3.78%', maskW: '4.5%', logoW: '7.6%' },
  peta: { cx: '4.59%', cy: '3.73%', maskW: '3.9%', logoW: '7.0%' },
  level3Intro: { cx: '4.59%', cy: '3.73%', maskW: '3.9%', logoW: '7.0%' },
  level1Char: { cx: '6.79%', cy: '3.48%', maskW: '3.5%', logoW: '6.8%' },
  level1Uraian: { cx: '4.39%', cy: '3.82%', maskW: '3.8%', logoW: '6.9%' },
  orientasi: { cx: '4.30%', cy: '3.73%', maskW: '3.8%', logoW: '6.9%' },
  orientasiHasil: { cx: '4.39%', cy: '3.81%', maskW: '3.8%', logoW: '6.9%' },
  nanjak: { cx: '4.39%', cy: '3.65%', maskW: '3.8%', logoW: '6.9%' },
  mudhun: { cx: '4.49%', cy: '3.73%', maskW: '3.6%', logoW: '6.8%' },
  jamu: { cx: '4.00%', cy: '3.73%', maskW: '3.6%', logoW: '6.7%' },
  ngolah: { cx: '4.20%', cy: '3.82%', maskW: '3.7%', logoW: '6.8%' },
  ngunjuk: { cx: '4.15%', cy: '3.65%', maskW: '3.7%', logoW: '6.8%' },
  grojogan: { cx: '4.20%', cy: '3.30%', maskW: '3.7%', logoW: '6.8%' },
  gladhen: { cx: '4.20%', cy: '3.56%', maskW: '3.8%', logoW: '6.8%' },
};

// Posisi logo UNESA transparan di sebelah kanan header tiap scene (bebas dari teks Evaluasi, dot progres, & tombol kanan)
const UNESA_PRESETS = {
  landing: { cx: '86.2%', cy: '5.1%', logoW: '2.7%' },
  studentHome: { cx: '86.2%', cy: '5.5%', logoW: '2.7%' },
  materiSlide: { cx: '85.2%', cy: '6.0%', logoW: '2.5%' },
  pengembang: { cx: '81.6%', cy: '3.8%', logoW: '3.2%' },
  peta: { cx: '89.2%', cy: '3.7%', logoW: '3.3%' },
  level3Intro: { cx: '89.2%', cy: '3.7%', logoW: '3.3%' },
  level1Char: { cx: '88.2%', cy: '3.6%', logoW: '3.3%' },
  level1Uraian: { cx: '79.6%', cy: '3.7%', logoW: '3.2%' },
  orientasi: { cx: '79.6%', cy: '3.7%', logoW: '3.2%' },
  orientasiHasil: { cx: '79.6%', cy: '3.7%', logoW: '3.2%' },
  nanjak: { cx: '79.6%', cy: '3.7%', logoW: '3.2%' },
  mudhun: { cx: '79.8%', cy: '3.7%', logoW: '3.2%' },
  jamu: { cx: '79.8%', cy: '3.7%', logoW: '3.2%' },
  ngolah: { cx: '79.8%', cy: '3.7%', logoW: '3.2%' },
  ngunjuk: { cx: '79.8%', cy: '3.7%', logoW: '3.2%' },
  grojogan: { cx: '79.8%', cy: '3.5%', logoW: '3.2%' },
  gladhen: { cx: '79.8%', cy: '3.6%', logoW: '3.2%' },
};

export function UnesaLogo({ variant = 'topRight', className = '' }) {
  if (variant === 'inline') {
    return (
      <div className={`pointer-events-none select-none shrink-0 flex items-center ${className}`}>
        <Image
          src="/assets/logo-unesa.png"
          alt="Logo UNESA"
          width={430}
          height={465}
          priority
          className="w-7 sm:w-8 md:w-9 h-auto object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]"
        />
      </div>
    );
  }

  if (variant === 'belowRightNav') {
    return (
      <div
        aria-hidden="true"
        className={`absolute right-2.5 sm:right-3.5 top-[6.6%] z-30 pointer-events-none select-none ${className}`}
      >
        <Image
          src="/assets/logo-unesa.png"
          alt="Logo UNESA"
          width={430}
          height={465}
          priority
          className="w-7 sm:w-9 md:w-10 h-auto object-contain drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]"
        />
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`absolute right-3 sm:right-4 top-2 sm:top-2.5 z-30 pointer-events-none select-none ${className}`}
    >
      <Image
        src="/assets/logo-unesa.png"
        alt="Logo UNESA"
        width={430}
        height={465}
        priority
        className="w-8 sm:w-10 md:w-11 h-auto object-contain drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]"
      />
    </div>
  );
}

export default function SceneLogo({ variant = 'topLeft', className = '' }) {
  if (variant === 'inline') {
    return (
      <div className={`pointer-events-none select-none shrink-0 flex items-center ${className}`}>
        <Image
          src="/assets/logo-rara-kuning.png"
          alt="Logo Legenda Rara Kuning"
          width={949}
          height={700}
          priority
          className="w-12 sm:w-14 md:w-16 h-auto object-contain drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)]"
        />
      </div>
    );
  }

  if (variant === 'topLeft') {
    return (
      <div
        aria-hidden="true"
        className={`absolute left-2.5 sm:left-3.5 top-1.5 sm:top-2 z-30 pointer-events-none select-none ${className}`}
      >
        <Image
          src="/assets/logo-rara-kuning.png"
          alt="Logo Legenda Rara Kuning"
          width={949}
          height={700}
          priority
          className="w-16 sm:w-20 md:w-24 h-auto object-contain drop-shadow-[0_3px_10px_rgba(0,0,0,0.9)]"
        />
      </div>
    );
  }

  const preset = SCENE_PRESETS[variant] || SCENE_PRESETS.peta;
  const unesaPreset = UNESA_PRESETS[variant] || UNESA_PRESETS.peta;

  return (
    <React.Fragment>
      {/* Penutup ikon segitiga/godhong lawas supaya menyatu karo bilah header */}
      <div
        aria-hidden="true"
        style={{
          left: preset.cx,
          top: preset.cy,
          width: preset.maskW,
        }}
        className="absolute -translate-x-1/2 -translate-y-1/2 aspect-square rounded-full bg-[#041e10] z-[18] pointer-events-none select-none"
      />
      {/* Logo Legenda Rara Kuning pas ing posisi logo header kiwa ndhuwur */}
      <div
        aria-hidden="true"
        style={{
          left: preset.cx,
          top: preset.cy,
          width: preset.logoW,
        }}
        className={`absolute -translate-x-1/2 -translate-y-[42%] z-[25] pointer-events-none select-none ${className}`}
      >
        <Image
          src="/assets/logo-rara-kuning.png"
          alt="Logo Legenda Rara Kuning"
          width={949}
          height={700}
          priority
          className="w-full h-auto object-contain drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]"
        />
      </div>
      {/* Logo UNESA transparan ing sisih tengen bilah header */}
      <div
        aria-hidden="true"
        style={{
          left: unesaPreset.cx,
          top: unesaPreset.cy,
          width: unesaPreset.logoW,
        }}
        className="absolute -translate-x-1/2 -translate-y-1/2 z-[25] pointer-events-none select-none"
      >
        <Image
          src="/assets/logo-unesa.png"
          alt="Logo UNESA"
          width={430}
          height={465}
          priority
          className="w-full h-auto object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]"
        />
      </div>
    </React.Fragment>
  );
}
