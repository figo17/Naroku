'use client';

import React from 'react';
import Link from 'next/link';

/**
 * Floating status banner for completed Level 2 missions.
 * Displays a locked/completed indicator until the student clicks "Baleni Misi" to replay,
 * or lets them skip directly to the next scene.
 */
export default function MissionCompletedBanner({
  isCompleted,
  isReplaying,
  onReplay,
  nextHref,
  nextLabel = 'Lanjut',
}) {
  if (!isCompleted || isReplaying) return null;

  return (
    <div className="fixed bottom-3 right-3 sm:bottom-4 sm:right-4 z-[60] flex flex-wrap items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-950/95 border-2 border-emerald-400/85 text-emerald-100 shadow-2xl backdrop-blur-md select-none">
      <span className="text-[10px] sm:text-xs font-extrabold flex items-center gap-1 whitespace-nowrap">
        <span>🔒</span>
        <span>Misi Rampung</span>
      </span>
      <button
        type="button"
        onClick={onReplay}
        className="px-2.5 py-0.5 rounded-full bg-stone-800 hover:bg-stone-700 border border-amber-400/60 text-amber-200 text-[10px] sm:text-xs font-bold cursor-pointer transition-all whitespace-nowrap"
      >
        ✏️ Baleni Misi
      </button>
      {nextHref && (
        <Link
          href={nextHref}
          className="px-2.5 py-0.5 rounded-full bg-gradient-to-r from-yellow-400 to-amber-500 hover:from-yellow-300 hover:to-amber-400 text-stone-950 text-[10px] sm:text-xs font-black shadow cursor-pointer transition-all whitespace-nowrap"
        >
          {nextLabel} ➜
        </Link>
      )}
    </div>
  );
}
