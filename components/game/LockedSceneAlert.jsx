'use client';

import React from 'react';
import Link from 'next/link';

/**
 * Modal alert displayed when a student clicks a navbar/scene link whose level is still locked.
 */
export default function LockedSceneAlert({ alert, onClose }) {
  if (!alert) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-stone-950/85 backdrop-blur-md font-sans select-none"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative max-w-md w-full bg-stone-900 border-2 border-red-500/85 rounded-2xl p-6 shadow-2xl text-center text-stone-100"
      >
        <div className="w-16 h-16 rounded-full bg-red-950/85 border-2 border-red-500/80 text-red-400 text-3xl flex items-center justify-center mx-auto mb-4 shadow-lg animate-pulse">
          🔒
        </div>

        <h3 className="text-xl font-serif font-black text-yellow-400">
          {alert.title || 'Adegan Isih Digembok!'}
        </h3>

        <p className="mt-3 text-xs sm:text-sm text-stone-300 leading-relaxed font-serif">
          {alert.message}
        </p>

        <div className="mt-6 flex flex-col sm:flex-row gap-2.5 justify-center">
          {alert.actionHref && (
            <Link
              href={alert.actionHref}
              onClick={onClose}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-gradient-to-r from-yellow-500 to-amber-500 hover:from-yellow-400 hover:to-amber-400 text-stone-950 font-black text-xs sm:text-sm shadow-lg active:scale-95 transition-all flex items-center justify-center gap-1.5"
            >
              <span>{alert.actionLabel || 'Bukak Misi'}</span>
            </Link>
          )}
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-stone-800 hover:bg-stone-700 border border-stone-600 text-stone-200 font-bold text-xs sm:text-sm transition-all cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
