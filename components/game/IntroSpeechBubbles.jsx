'use client';

import React from 'react';

/**
 * Bubble teks percakapan awal scene (sadurunge karakter mlaku maju).
 * Nampilake rong gelembung teks ala perkamen Jawa ing ndhuwure sprite Putri Rara Kuning & Rara Runting.
 */
function SpeechBubble({ speaker, text, tailSide = 'left', className = '' }) {
  return (
    <div
      className={`relative flex flex-col items-center rounded-[3.2cqw] bg-gradient-to-b from-[#fff8e6] via-[#fbeec8] to-[#f1dc9e] border-[1.5px] sm:border-2 border-[#a97629] px-[2.4cqw] pt-[3.2cqw] pb-[2cqw] shadow-[0_6px_18px_rgba(0,0,0,0.62)] ${className}`}
    >
      {/* Lencana Jeneng Paraga ing Ndhuwur */}
      <div className="-mt-[5.2cqw] mb-[0.8cqw] px-[2.6cqw] py-[0.5cqw] rounded-full bg-gradient-to-b from-[#7a4b15] to-[#4c2b08] border border-[#eab34a] shadow-md whitespace-nowrap">
        <span className="block text-[clamp(6.5px,2.45cqw,11.5px)] font-black tracking-wide text-[#fff3c4] leading-none">
          {speaker}
        </span>
      </div>

      {/* Isi Teks Pacelathon */}
      <p className="text-[clamp(6.5px,2.65cqw,12px)] leading-[1.28] font-bold font-serif text-[#2a1705] text-center">
        {text}
      </p>

      {/* Buntut Gelembung Ngisor Nuding Menyang Sirah Putri */}
      <svg
        viewBox="0 0 24 14"
        aria-hidden="true"
        className={`absolute -bottom-[2.8cqw] w-[4.4cqw] h-[2.8cqw] min-w-[10px] min-h-[7px] pointer-events-none ${
          tailSide === 'right' ? 'right-[20%]' : 'left-[20%]'
        }`}
      >
        <path
          d={tailSide === 'right' ? 'M 4 0 L 18 13 L 17 0 Z' : 'M 7 0 L 6 13 L 20 0 Z'}
          fill="#f1dc9e"
        />
        <path
          d={tailSide === 'right' ? 'M 4 0 L 18 13 L 17 0' : 'M 7 0 L 6 13 L 20 0'}
          fill="none"
          stroke="#a97629"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

export default function IntroSpeechBubbles({
  visible = true,
  leftBubble,
  rightBubble,
  left = '3%',
  bottom = '48%',
  width = '35%',
  onDismiss,
}) {
  if (!visible) return null;

  return (
    <div
      onClick={onDismiss}
      title="Obahake karakter utawa klik kanggo nutup pacelathon"
      style={{
        left,
        bottom,
        width,
        containerType: 'inline-size',
      }}
      className="absolute z-[32] flex items-end justify-center gap-[2.2cqw] pointer-events-auto cursor-pointer select-none"
    >
      {leftBubble && (
        <SpeechBubble
          speaker={leftBubble.speaker}
          text={leftBubble.text}
          tailSide="right"
          className="flex-1 min-w-0 -translate-y-[1.8cqw]"
        />
      )}
      {rightBubble && (
        <SpeechBubble
          speaker={rightBubble.speaker}
          text={rightBubble.text}
          tailSide="left"
          className="flex-1 min-w-0"
        />
      )}
    </div>
  );
}
