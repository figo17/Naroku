'use client';

import React from 'react';

/**
 * Re-mounted automatically by Next.js App Router on every route change inside (game),
 * giving a smooth, gentle fade-in transition between scenes.
 */
export default function GameSceneTemplate({ children }) {
  return (
    <div className="w-full h-full flex flex-col relative scene-transition">
      {children}
    </div>
  );
}
