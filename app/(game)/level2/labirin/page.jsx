'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import AnalogJoystick from '@/components/game/AnalogJoystick';
import PixelRoroPair from '@/components/game/PixelRoroPair';
import { recordLevel2Mission, hasCompletedLevel2Mission } from '@/lib/level2Progress';
import MissionCompletedBanner from '@/components/game/MissionCompletedBanner';
import walkMask from '@/data/labirinWalkMask.json';

const MASK_W = walkMask.w; // 160
const MASK_H = walkMask.h; // 90
const MASK_ROWS = walkMask.rows;

// Koordinat ing persen (%) layar 16:9 (1280x720)
const START_POS = { x: 20.5, y: 60.5 };
const EXIT_POS = { x: 86.2, y: 59.5 };
const PRASASTI_POS = { x: 53.6, y: 73.2 };
const SPEED_X = 11.5; // % / detik
const SPEED_Y = 16.5; // % / detik (proporsional rasio 16:9)

function isWalkablePct(px, py) {
  const offsets = [
    [0, 0],
    [-0.5, -0.35],
    [0.5, -0.35],
    [-0.5, 0.35],
    [0.5, 0.35],
  ];
  for (const [ox, oy] of offsets) {
    const gx = Math.floor(((px + ox) / 100) * MASK_W);
    const gy = Math.floor(((py + oy) / 100) * MASK_H);
    if (gx < 0 || gx >= MASK_W || gy < 0 || gy >= MASK_H) return false;
    if (MASK_ROWS[gy][gx] !== '1') return false;
  }
  return true;
}

export default function Level2LabirinPage() {
  const router = useRouter();
  const supabase = createClient();
  const audioCtxRef = useRef(null);
  const doneRef = useRef(false);

  const [loading, setLoading] = useState(true);
  const [pos, setPos] = useState(START_POS);
  const posRef = useRef({ ...START_POS });
  const [isWalking, setIsWalking] = useState(false);
  const [facingLeft, setFacingLeft] = useState(false);
  const [readPrasasti, setReadPrasasti] = useState(false);
  const [audioPlaying, setAudioPlaying] = useState(false);

  const analogRef = useRef({ x: 0, y: 0, active: false });
  const keysRef = useRef(new Set());
  const walkTimerRef = useRef(null);

  const [toast, setToast] = useState(null);
  const [showPrasastiModal, setShowPrasastiModal] = useState(false);
  const [missionCompleted, setMissionCompleted] = useState(false);
  const [isReplaying, setIsReplaying] = useState(false);

  useEffect(() => {
    router.prefetch('/level2/gladhen');
    supabase.auth
      .getUser()
      .then(async ({ data: { user } }) => {
        if (!user) router.push('/login?role=murid');
        else {
          const done = await hasCompletedLevel2Mission(supabase, 'labirin');
          setMissionCompleted(done);
        }
      })
      .finally(() => setLoading(false));
  }, [router, supabase]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  const playSound = useCallback((type) => {
    if (typeof window === 'undefined') return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!audioCtxRef.current && AudioCtx) audioCtxRef.current = new AudioCtx();
      const ctx = audioCtxRef.current;
      if (!ctx) return;
      if (ctx.state === 'suspended') ctx.resume();
      const now = ctx.currentTime;
      if (type === 'victory') {
        [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now + i * 0.09);
          gain.gain.setValueAtTime(0.22, now + i * 0.09);
          gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.35);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + i * 0.09);
          osc.stop(now + i * 0.09 + 0.38);
        });
      } else if (type === 'chime') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(660, now);
        osc.frequency.exponentialRampToValueAtTime(990, now + 0.16);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.26);
      }
    } catch {
      // ignore audio errors
    }
  }, []);

  const handleFinish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    analogRef.current = { x: 0, y: 0, active: false };
    setIsWalking(false);
    playSound('victory');
    recordLevel2Mission(supabase, 'labirin');
    router.push('/level2/gladhen');
  }, [playSound, router, supabase]);

  const handleInteract = useCallback(() => {
    const p = posRef.current;
    const distPrasasti = Math.hypot(p.x - PRASASTI_POS.x, p.y - PRASASTI_POS.y);
    const distExit = Math.hypot(p.x - EXIT_POS.x, p.y - EXIT_POS.y);

    if (distExit < 7.5) {
      handleFinish();
    } else if (distPrasasti < 9.5) {
      playSound('chime');
      setReadPrasasti(true);
      setShowPrasastiModal(true);
    } else {
      setToast({
        text: '🧭 Terus mlaku ngliwati lorong lemah menyang gerbang "Metu →" ing sisih tengen!',
      });
    }
  }, [handleFinish, playSound]);

  useEffect(() => {
    let raf;
    let lastTime = performance.now();

    const loop = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (!doneRef.current && !showPrasastiModal) {
        let ix = analogRef.current.active ? analogRef.current.x : 0;
        let iy = analogRef.current.active ? analogRef.current.y : 0;
        const keys = keysRef.current;
        if (keys.has('ArrowUp') || keys.has('KeyW')) iy -= 1;
        if (keys.has('ArrowDown') || keys.has('KeyS')) iy += 1;
        if (keys.has('ArrowLeft') || keys.has('KeyA')) ix -= 1;
        if (keys.has('ArrowRight') || keys.has('KeyD')) ix += 1;

        const mag = Math.hypot(ix, iy);
        if (mag > 0.08) {
          const norm = mag > 1 ? 1 / mag : 1;
          const dx = ix * norm * SPEED_X * dt;
          const dy = iy * norm * SPEED_Y * dt;

          if (dx < -0.02) setFacingLeft(true);
          else if (dx > 0.02) setFacingLeft(false);

          setIsWalking(true);
          if (walkTimerRef.current) clearTimeout(walkTimerRef.current);
          walkTimerRef.current = setTimeout(() => setIsWalking(false), 160);

          const cur = posRef.current;
          let nx = cur.x;
          let ny = cur.y;

          // Sliding tabrakan sumbu X & Y saka peta piksel background asli
          if (isWalkablePct(cur.x + dx, cur.y)) nx = cur.x + dx;
          if (isWalkablePct(nx, cur.y + dy)) ny = cur.y + dy;

          if (nx !== cur.x || ny !== cur.y) {
            const next = { x: nx, y: ny };
            posRef.current = next;
            setPos(next);

            // Tekan gerbang "Metu →" ing sisih tengen
            if (nx >= 85.2 && Math.abs(ny - EXIT_POS.y) < 5.5) {
              handleFinish();
            }
          }
        }
      }

      raf = requestAnimationFrame(loop);
    };

    const onKeyDown = (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) {
        e.preventDefault();
        keysRef.current.add(e.code);
      } else if (e.code === 'KeyE' || e.code === 'Space') {
        e.preventDefault();
        handleInteract();
      }
    };
    const onKeyUp = (e) => keysRef.current.delete(e.code);

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    raf = requestAnimationFrame(loop);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      cancelAnimationFrame(raf);
      if (walkTimerRef.current) clearTimeout(walkTimerRef.current);
    };
  }, [handleFinish, handleInteract, showPrasastiModal]);

  if (loading) {
    return (
      <div className="w-screen h-screen bg-[#04120a] flex flex-col items-center justify-center text-yellow-400 gap-3 font-sans select-none">
        <div className="w-10 h-10 border-4 border-yellow-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-amber-200">Mbukak Labirin Alas Gunung Wilis...</p>
      </div>
    );
  }

  // Posisi titik abang live ing minimap pojok kiwa ndhuwur (x=3.5..12.8%, y=23.6..38.0%)
  const miniX = 3.6 + Math.max(0, Math.min(1, (pos.x - 16) / 72)) * 9.0;
  const miniY = 23.8 + Math.max(0, Math.min(1, (pos.y - 26) / 60)) * 13.8;
  const nearPrasasti = Math.hypot(pos.x - PRASASTI_POS.x, pos.y - PRASASTI_POS.y) < 9.5;

  return (
    <div className="relative w-screen h-screen bg-[#04120a] text-stone-100 flex items-center justify-center overflow-hidden select-none font-sans">
      <div className="relative w-full h-full max-w-[calc(100vh*16/9)] max-h-[calc(100vw*9/16)] aspect-[16/9] overflow-hidden shadow-2xl">
        {/* Background Labirin Asli 16:9 */}
        <Image
          src="/assets/level2/screen_labirin_polos.jpg"
          alt="Labirin Alas Gunung Wilis"
          fill
          priority
          sizes="100vw"
          className="object-contain object-center"
        />

        {/* Top Navbar Hitboxes (Exact 16:9 Unified Coordinates) */}
        <Link
          href="/beranda"
          title="Rara Kuning – Bali menyang Beranda"
          className="absolute left-[1.5%] top-[0.5%] w-[28.0%] h-[8.5%] rounded-md bg-transparent hover:bg-yellow-400/10 cursor-pointer z-30"
        />
        <Link
          href="/beranda"
          title="Menu Beranda"
          className="absolute left-[33.0%] top-[1.5%] w-[6.2%] h-[6.5%] rounded-md bg-transparent hover:bg-yellow-400/10 cursor-pointer z-30"
        />
        <Link
          href="/cptp"
          title="Capaian lan Tujuan Pasinaon (CP/TP)"
          className="absolute left-[42.8%] top-[1.5%] w-[7.0%] h-[6.5%] rounded-md bg-transparent hover:bg-yellow-400/10 cursor-pointer z-30"
        />
        <Link
          href="/profile"
          title="Profil Murid"
          className="absolute left-[53.2%] top-[1.5%] w-[11.2%] h-[6.5%] rounded-md bg-transparent hover:bg-yellow-400/10 cursor-pointer z-30"
        />
        <Link
          href="/pengembang"
          title="Profil Pengembang"
          className="absolute left-[67.8%] top-[1.5%] w-[16.8%] h-[6.5%] rounded-md bg-transparent hover:bg-yellow-400/10 cursor-pointer z-30"
        />
        <button
          type="button"
          onClick={() => setAudioPlaying((p) => !p)}
          title={audioPlaying ? 'Pateni Swara' : 'Uripake Swara'}
          className="absolute left-[93.4%] top-[0.8%] w-[4.4%] h-[7.6%] rounded-full bg-transparent hover:bg-yellow-400/20 cursor-pointer z-30 flex items-center justify-center"
        >
          {audioPlaying && (
            <span className="w-2.5 h-2.5 rounded-full bg-yellow-400 animate-ping opacity-75" />
          )}
        </button>

        {/* Live Tracking Dot ing Minimap Artwork */}
        <div
          className="absolute z-25 w-2.5 h-2.5 rounded-full bg-red-500 border border-yellow-200 shadow-[0_0_8px_rgba(239,68,68,0.95)] -translate-x-1/2 -translate-y-1/2 pointer-events-none transition-all duration-75"
          style={{ left: `${miniX}%`, top: `${miniY}%` }}
        />

        {/* Hitbox Prasasti ing Tengah */}
        <button
          type="button"
          onClick={() => {
            playSound('chime');
            setReadPrasasti(true);
            setShowPrasastiModal(true);
          }}
          title={readPrasasti ? 'Prasasti Gunung Wilis (Wis diwaca)' : 'Waca Prasasti Gunung Wilis'}
          className={`absolute -translate-x-1/2 -translate-y-1/2 w-[4.8%] h-[10%] rounded-full z-20 cursor-pointer bg-transparent hover:bg-yellow-300/20 ${
            nearPrasasti ? 'ring-2 ring-yellow-300/90 animate-pulse' : ''
          }`}
          style={{ left: `${PRASASTI_POS.x}%`, top: `${PRASASTI_POS.y}%` }}
        />

        {/* Hitbox Gerbang Metu (Tengen) */}
        <button
          type="button"
          onClick={handleInteract}
          title="Gerbang Metu"
          className="absolute left-[87.2%] top-[50%] w-[7.5%] h-[14%] rounded-xl z-20 cursor-pointer bg-transparent hover:bg-yellow-300/20"
        />

        {/* Hitbox Tombol Interaksi (Kanan Bawah ing Artwork) */}
        <button
          type="button"
          onClick={handleInteract}
          title="Interaksi (E / Spasi)"
          aria-label="Interaksi"
          className={`absolute left-[87.2%] top-[74.0%] w-[10.8%] h-[19.8%] rounded-full z-30 cursor-pointer bg-transparent hover:bg-yellow-300/20 active:scale-95 transition-all ${
            nearPrasasti ? 'ring-4 ring-yellow-300/90 animate-pulse' : ''
          }`}
        />

        {/* Sprite 2D Pixel Art (Rara Runting & Rara Kuning) */}
        <div
          className="absolute z-25 pointer-events-none"
          style={{
            left: `${pos.x}%`,
            top: `${pos.y}%`,
            transform: 'translate(-50%, -90%)',
          }}
        >
          <PixelRoroPair
            isWalking={isWalking}
            facingLeft={facingLeft}
            heightCss="clamp(34px, 8.6vh, 60px)"
          />
        </div>

        {/* Analog Kontroler 360° (pas ing pojok kiwa ngisor) */}
        <AnalogJoystick
          onChange={(v) => {
            analogRef.current = v;
          }}
        />
      </div>

      {/* Modal Prasasti */}
      {showPrasastiModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="max-w-md w-full bg-stone-900 border-2 border-yellow-500/80 rounded-2xl p-5 shadow-2xl text-center">
            <div className="text-3xl mb-2">📜</div>
            <h3 className="font-serif font-black text-yellow-400 text-lg">
              Prasasti Alas Gunung Wilis
            </h3>
            <p className="mt-2.5 text-xs sm:text-sm text-stone-200 leading-relaxed">
              &ldquo;Sabar lan rukun iku kunci kanggo ngliwati dalan kang ruwet. Terusna langkahmu menyang gerbang <strong>Metu ➜</strong> ing sisih tengen!&rdquo;
            </p>
            <button
              type="button"
              onClick={() => setShowPrasastiModal(false)}
              className="mt-4 px-5 py-2 rounded-full bg-yellow-500 hover:bg-yellow-400 text-stone-950 font-black text-xs cursor-pointer"
            >
              Ngerti &amp; Tutup
            </button>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 max-w-md w-[90%] px-4 py-2 rounded-2xl border bg-stone-900/95 border-yellow-400 text-yellow-300 text-xs sm:text-sm font-bold shadow-2xl">
          {toast.text}
        </div>
      )}
      <MissionCompletedBanner
        isCompleted={missionCompleted}
        isReplaying={isReplaying}
        onReplay={() => setIsReplaying(true)}
        nextHref="/level2/gladhen"
        nextLabel="Gladhen Nulis"
      />
    </div>
  );
}
