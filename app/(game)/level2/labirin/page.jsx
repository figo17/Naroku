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
import IntroSpeechBubbles from '@/components/game/IntroSpeechBubbles';

// 17 cols x 9 rows (0 = path, 1 = hedge wall)
const MAZE = [
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  [1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1],
  [1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 1, 1, 0, 1],
  [1, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1],
  [0, 0, 1, 1, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 0],
  [1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1],
  [1, 1, 1, 0, 1, 1, 1, 1, 0, 1, 1, 1, 1, 0, 1, 0, 1],
  [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
];

const COLS = MAZE[0].length;
const ROWS = MAZE.length;
const START_CELL = { x: 1.3, y: 4.5 };
const EXIT_CELL = { x: 16.5, y: 4.5 };
const PRASASTI_CELL = { x: 8.5, y: 6.5 };
const PLAYER_RADIUS = 0.28;
const MOVE_SPEED = 3.2; // cells per second

function isWalkable(cx, cy) {
  const sample = [
    [cx - PLAYER_RADIUS, cy - PLAYER_RADIUS * 0.7],
    [cx + PLAYER_RADIUS, cy - PLAYER_RADIUS * 0.7],
    [cx - PLAYER_RADIUS, cy + PLAYER_RADIUS * 0.7],
    [cx + PLAYER_RADIUS, cy + PLAYER_RADIUS * 0.7],
  ];
  for (const [sx, sy] of sample) {
    const col = Math.floor(sx);
    const row = Math.floor(sy);
    if (row < 0 || row >= ROWS || col < 0 || col >= COLS) return false;
    if (MAZE[row][col] === 1) return false;
  }
  return true;
}

export default function Level2LabirinPage() {
  const router = useRouter();
  const supabase = createClient();
  const audioCtxRef = useRef(null);
  const doneRef = useRef(false);

  const [loading, setLoading] = useState(true);
  const [pos, setPos] = useState(START_CELL);
  const posRef = useRef({ ...START_CELL });
  const [isWalking, setIsWalking] = useState(false);
  const [facingLeft, setFacingLeft] = useState(false);
  const [hasMoved, setHasMoved] = useState(false);
  const [readPrasasti, setReadPrasasti] = useState(false);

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
    const distPrasasti = Math.hypot(p.x - PRASASTI_CELL.x, p.y - PRASASTI_CELL.y);
    const distExit = Math.hypot(p.x - EXIT_CELL.x, p.y - EXIT_CELL.y);

    if (distExit < 1.8) {
      handleFinish();
    } else if (distPrasasti < 1.8) {
      playSound('chime');
      setReadPrasasti(true);
      setShowPrasastiModal(true);
    } else {
      setToast({
        text: '🧭 Terus mlaku menyang gerbang "Metu →" ing sisih tengen (utawa mampir Prasasti ing tengah)!',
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
          const dx = ix * norm * MOVE_SPEED * dt;
          const dy = iy * norm * MOVE_SPEED * dt;

          if (dx < -0.01) setFacingLeft(true);
          else if (dx > 0.01) setFacingLeft(false);

          setHasMoved(true);
          setIsWalking(true);
          if (walkTimerRef.current) clearTimeout(walkTimerRef.current);
          walkTimerRef.current = setTimeout(() => setIsWalking(false), 160);

          const cur = posRef.current;
          let nx = cur.x;
          let ny = cur.y;

          // Separate X & Y collision for buttery corner sliding
          if (isWalkable(cur.x + dx, cur.y)) nx = cur.x + dx;
          if (isWalkable(nx, cur.y + dy)) ny = cur.y + dy;

          if (nx !== cur.x || ny !== cur.y) {
            const next = { x: nx, y: ny };
            posRef.current = next;
            setPos(next);

            // Exit check at "Metu →" archway
            if (nx >= 15.95 && Math.abs(ny - 4.5) < 0.75) {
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

  const nearPrasasti = Math.hypot(pos.x - PRASASTI_CELL.x, pos.y - PRASASTI_CELL.y) < 1.5;

  return (
    <div className="relative w-screen h-screen bg-[#04120a] text-stone-100 flex items-center justify-center overflow-hidden select-none font-sans">
      <div className="relative w-full h-full max-w-[calc(100vh*16/9)] max-h-[calc(100vw*9/16)] aspect-[16/9] overflow-hidden shadow-2xl">
        {/* Background Header + Ornate Frame Lv 2 - Mucuk */}
        <Image
          src="/assets/level2/screen_pring_tanpa_cewe.jpg"
          alt="Frame Lv 2 - Mucuk"
          fill
          priority
          sizes="100vw"
          className="object-contain object-center"
        />

        {/* Forest Backdrop inside Ornate Gold Border */}
        <div
          className="absolute rounded-[22px] overflow-hidden shadow-inner"
          style={{
            left: '1.9%',
            top: '21.4%',
            width: '96.2%',
            height: '74.8%',
            background:
              'radial-gradient(circle at 50% 45%, #174927 0%, #0d2e19 65%, #071b0e 100%)',
          }}
        >
          {/* Ambient fireflies */}
          <span className="absolute left-[14%] top-[18%] w-2 h-2 rounded-full bg-yellow-300/80 blur-[1px] animate-pulse" />
          <span className="absolute left-[88%] top-[24%] w-2 h-2 rounded-full bg-amber-300/80 blur-[1px] animate-pulse" />
          <span className="absolute left-[11%] top-[74%] w-1.5 h-1.5 rounded-full bg-yellow-200/70 blur-[1px] animate-pulse" />
          <span className="absolute left-[91%] top-[68%] w-2 h-2 rounded-full bg-yellow-300/75 blur-[1px] animate-pulse" />

          {/* Back / Map compact nav pills (top-center inside forest frame) */}
          <div className="absolute top-2 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2">
            <Link
              href="/level2/kembang"
              className="px-2.5 py-1 rounded-full bg-stone-950/85 hover:bg-stone-900 border border-yellow-500/50 text-yellow-300 text-[9px] sm:text-[11px] font-bold"
            >
              ⬅ Kembang Pusaka
            </Link>
            <Link
              href="/peta"
              className="px-2.5 py-1 rounded-full bg-stone-950/85 hover:bg-stone-900 border border-yellow-500/50 text-yellow-300 text-[9px] sm:text-[11px] font-bold"
            >
              🗺️ Peta
            </Link>
          </div>

          {/* Top-Left Live Minimap */}
          <div className="absolute left-[2.2%] top-[3.5%] z-30 w-[10.5%] aspect-square rounded-xl bg-[#072112]/95 border-2 border-yellow-400 p-1.5 shadow-xl">
            <div
              className="w-full h-full grid relative rounded-md overflow-hidden"
              style={{
                gridTemplateColumns: `repeat(${COLS}, 1fr)`,
                gridTemplateRows: `repeat(${ROWS}, 1fr)`,
              }}
            >
              {MAZE.map((row, r) =>
                row.map((cell, c) => (
                  <div
                    key={`${r}-${c}`}
                    className={cell === 1 ? 'bg-[#367e2c]' : 'bg-[#d8b07b]'}
                  />
                ))
              )}
              {/* Exit Flag */}
              <div
                className="absolute w-1.5 h-1.5 bg-emerald-400 border border-white rounded-sm -translate-x-1/2 -translate-y-1/2"
                style={{
                  left: `${(EXIT_CELL.x / COLS) * 100}%`,
                  top: `${(EXIT_CELL.y / ROWS) * 100}%`,
                }}
              />
              {/* Live Player Red Dot */}
              <div
                className="absolute w-2 h-2 bg-red-500 border border-yellow-200 rounded-full -translate-x-1/2 -translate-y-1/2 shadow"
                style={{
                  left: `${(pos.x / COLS) * 100}%`,
                  top: `${(pos.y / ROWS) * 100}%`,
                }}
              />
            </div>
          </div>

          {/* MAIN INTERACTIVE PIXEL-ART HEDGE MAZE */}
          <div
            className="absolute z-10"
            style={{
              left: '14.5%',
              top: '12.5%',
              width: '71%',
              height: '78%',
            }}
          >
            {/* Tile Grid */}
            <div
              className="w-full h-full grid rounded-xl overflow-hidden shadow-[0_12px_30px_rgba(0,0,0,0.75)] border-2 border-[#2a5c1d]"
              style={{
                gridTemplateColumns: `repeat(${COLS}, 1fr)`,
                gridTemplateRows: `repeat(${ROWS}, 1fr)`,
              }}
            >
              {MAZE.map((row, r) =>
                row.map((cell, c) => {
                  if (cell === 1) {
                    const showFlower = (r * 7 + c * 13) % 5 === 0;
                    const southOpen = r + 1 < ROWS && MAZE[r + 1][c] === 0;
                    return (
                      <div
                        key={`${r}-${c}`}
                        className="relative"
                        style={{
                          background:
                            'radial-gradient(circle at 30% 28%, #6dbb3d 0%, #448c25 52%, #295a19 100%)',
                          boxShadow: southOpen
                            ? 'inset 0 -5px 0 #1c4410, inset 0 2px 0 rgba(190,242,100,0.35)'
                            : 'inset 0 2px 0 rgba(190,242,100,0.28), inset 0 -2px 0 rgba(15,40,10,0.45)',
                        }}
                      >
                        {showFlower && (
                          <span className="absolute right-[20%] top-[22%] w-1.5 h-1.5 rounded-full bg-white shadow-[0_0_4px_rgba(255,255,255,0.8)]" />
                        )}
                      </div>
                    );
                  }
                  return (
                    <div
                      key={`${r}-${c}`}
                      style={{
                        background:
                          (r + c) % 2 === 0
                            ? 'linear-gradient(180deg, #deb57d 0%, #cfa167 100%)'
                            : 'linear-gradient(180deg, #d7ac72 0%, #c89a5f 100%)',
                        boxShadow: 'inset 0 0 6px rgba(101,67,33,0.18)',
                      }}
                    />
                  );
                })
              )}
            </div>

            {/* Entrance Sign: Miwiti → (Left Arch) */}
            <div
              className="absolute -translate-y-1/2 z-20 pointer-events-none flex flex-col items-center"
              style={{ left: '-7.8%', top: `${(4.5 / ROWS) * 100}%` }}
            >
              <div className="w-9 sm:w-12 h-11 sm:h-14 rounded-t-full border-2 border-emerald-400/90 bg-gradient-to-t from-amber-300 via-yellow-200/80 to-amber-500/40 shadow-[0_0_20px_rgba(250,204,21,0.75)]" />
              <span className="-mt-6 px-1.5 py-0.5 rounded bg-amber-100 border-2 border-amber-900 text-amber-950 font-black text-[8px] sm:text-[10px] shadow whitespace-nowrap">
                Miwiti➜
              </span>
            </div>

            {/* Exit Sign: Metu → (Right Arch) */}
            <button
              type="button"
              onClick={handleInteract}
              className="absolute -translate-y-1/2 z-20 flex flex-col items-center cursor-pointer group"
              style={{ right: '-7.8%', top: `${(4.5 / ROWS) * 100}%` }}
              title="Gerbang Metu"
            >
              <div className="w-9 sm:w-12 h-11 sm:h-14 rounded-t-full border-2 border-yellow-300 bg-gradient-to-t from-amber-300 via-yellow-200/90 to-emerald-400/50 shadow-[0_0_24px_rgba(250,204,21,0.9)] animate-pulse" />
              <span className="-mt-6 px-1.5 py-0.5 rounded bg-amber-100 group-hover:bg-yellow-300 border-2 border-amber-900 text-amber-950 font-black text-[8px] sm:text-[10px] shadow whitespace-nowrap">
                Metu➜
              </span>
            </button>

            {/* Stone Prasasti Marker in Center Alcove */}
            <button
              type="button"
              onClick={() => {
                playSound('chime');
                setReadPrasasti(true);
                setShowPrasastiModal(true);
              }}
              title="Prasasti Gunung Wilis"
              className={`absolute -translate-x-1/2 -translate-y-1/2 z-15 flex flex-col items-center cursor-pointer transition-transform hover:scale-110 ${
                nearPrasasti ? 'animate-bounce' : ''
              }`}
              style={{
                left: `${(PRASASTI_CELL.x / COLS) * 100}%`,
                top: `${(PRASASTI_CELL.y / ROWS) * 100}%`,
              }}
            >
              <div className="w-5 h-6 sm:w-6 sm:h-7 rounded-t-full bg-stone-400 border-2 border-stone-700 shadow-md flex items-center justify-center text-[9px] sm:text-[11px]">
                {readPrasasti ? '✓' : '📜'}
              </div>
            </button>

            {/* Walking 2D Pixel Art Sprite Pair (Scaled for Maze Corridors!) */}
            <div
              className="absolute z-25 pointer-events-none"
              style={{
                left: `${(pos.x / COLS) * 100}%`,
                top: `${(pos.y / ROWS) * 100}%`,
                transform: 'translate(-50%, -72%)',
              }}
            >
              <PixelRoroPair
                isWalking={isWalking}
                facingLeft={facingLeft}
                heightCss="clamp(30px, 7.6vh, 52px)"
              />
            </div>
          </div>

          {/* Speech Bubbles at Start */}
          <IntroSpeechBubbles
            visible={!hasMoved}
            onDismiss={() => setHasMoved(true)}
            left="16%"
            bottom="64%"
            width="42%"
            leftBubble={{
              speaker: 'Putri Rara Kuning',
              text: 'Dalane katon ruwet dhik, aku wedi yen kesasar.',
            }}
            rightBubble={{
              speaker: 'Putri Rara Runting',
              text: 'Aja kuwatir Mbakyu..., mlaku alon-alon wae menyang gerbang "Metu →"!',
            }}
          />

          {/* Bottom-Right Interaksi Button */}
          <button
            type="button"
            onClick={handleInteract}
            title="Interaksi (E / Spasi)"
            className={`absolute right-[2.2%] bottom-[4%] z-30 w-14 h-14 sm:w-16 sm:h-16 md:w-20 md:h-20 rounded-full border-[3px] flex flex-col items-center justify-center shadow-2xl active:scale-95 transition-all cursor-pointer ${
              nearPrasasti
                ? 'bg-amber-950/95 border-yellow-300 text-yellow-300 animate-pulse'
                : 'bg-[#072112]/90 hover:bg-[#0d3a20] border-yellow-400 text-yellow-300'
            }`}
          >
            <span className="text-lg sm:text-2xl leading-none">✋</span>
            <span className="text-[8px] sm:text-[10px] font-black tracking-wide mt-0.5 text-amber-100">
              Interaksi
            </span>
          </button>

          {/* Interactive 360° Analog Controller (Bottom-Left) */}
          <AnalogJoystick
            onChange={(v) => {
              analogRef.current = v;
            }}
          />
        </div>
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
