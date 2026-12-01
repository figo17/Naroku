'use client';

import React from 'react';
import Image from 'next/image';

/**
 * Logo Legenda Rara Kuning.
 * - Preset scene topbar: pas menutup ikon lingkaran segitiga/daun pada artwork di kiri atas dan sedikit lebih besar.
 * - `topLeft`: logo mengambang di pojok kiri atas halaman/scene yang belum punya bilah menu atas.
 * - `inline`: logo sebaris untuk header / samping tombol navigasi kiri atas tanpa menutupi tombol.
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
    </React.Fragment>
  );
}
