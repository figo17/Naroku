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
import SceneLogo, { UnesaLogo } from '@/components/game/SceneLogo';
import IntroSpeechBubbles from '@/components/game/IntroSpeechBubbles';

const SPEED_X = 16.5;
const SPEED_Y = 13.0;

function lerpVal(a, b, t) {
  const clamped = Math.max(0, Math.min(1, t));
  return a + (b - a) * clamped;
}

// Batas garis ngarep wit gedhe sing ambruk (diagonal kiwa-ndhuwur menyang tengen-ngisor)
// supaya karakter ora bisa mlaku nglumpati gambar wit sadurunge ditebang 100%.
function getUncutTreeMinY(x) {
  const pts = [
    [18, 76.0],
    [26, 64.5],
    [42, 63.5],
    [52, 64.5],
    [56, 67.5],
    [61, 73.0],
    [64, 77.5],
  ];
  if (x <= pts[0][0]) return pts[0][1];
  if (x >= pts[pts.length - 1][0]) return pts[pts.length - 1][1];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    if (x >= x0 && x <= x1) {
      return lerpVal(y0, y1, (x - x0) / (x1 - x0));
    }
  }
  return 65.0;
}

// Koridor dalan lemah sing kabukak ing tengah wit sawise ditebang 100%
function getCutCorridorBoundsX(y) {
  const pts = [
    [36.5, 64.0, 68.2],
    [44.0, 61.5, 65.2],
    [51.0, 60.5, 62.4],
    [56.5, 59.0, 61.5],
    [60.5, 54.5, 62.0],
    [65.0, 39.0, 64.0],
  ];
  if (y <= pts[0][0]) return [pts[0][1], pts[0][2]];
  if (y >= pts[pts.length - 1][0]) return [pts[pts.length - 1][1], pts[pts.length - 1][2]];
  for (let i = 0; i < pts.length - 1; i++) {
    const [y0, l0, r0] = pts[i];
    const [y1, l1, r1] = pts[i + 1];
    if (y >= y0 && y <= y1) {
      const t = (y - y0) / (y1 - y0);
      return [lerpVal(l0, l1, t), lerpVal(r0, r1, t)];
    }
  }
  return [44.0, 63.5];
}

export default function Level2AlasKapakPage() {
  const router = useRouter();
  const supabase = createClient();
  const analogRef = useRef({ x: 0, y: 0, active: false });
  const walkStopTimerRef = useRef(null);
  const audioCtxRef = useRef(null);
  const doneRef = useRef(false);
  const lastBlockToastRef = useRef(0);

  const [loading, setLoading] = useState(true);
  const [charPos, setCharPos] = useState({ x: 22, y: 84 });
  const charPosRef = useRef({ x: 22, y: 84 });
  const [facingLeft, setFacingLeft] = useState(false);
  const [isWalking, setIsWalking] = useState(false);
  const [hasMoved, setHasMoved] = useState(false);

  useEffect(() => {
    if (isWalking) setHasMoved(true);
  }, [isWalking]);

  const [hasAxe, setHasAxe] = useState(false);
  const hasAxeRef = useRef(false);
  const [chopProgress, setChopProgress] = useState(0);
  const chopProgressRef = useRef(0);
  const [treeCleared, setTreeCleared] = useState(false);
  const treeClearedRef = useRef(false);
  const [isChopping, setIsChopping] = useState(false);
  const [woodChips, setWoodChips] = useState([]);
  const [toast, setToast] = useState(null);
  const [missionCompleted, setMissionCompleted] = useState(false);
  const [isReplaying, setIsReplaying] = useState(false);

  useEffect(() => {
    hasAxeRef.current = hasAxe;
  }, [hasAxe]);
  useEffect(() => {
    chopProgressRef.current = chopProgress;
  }, [chopProgress]);
  useEffect(() => {
    treeClearedRef.current = treeCleared;
  }, [treeCleared]);

  useEffect(() => {
    router.prefetch('/level2/kali');
    supabase.auth
      .getUser()
      .then(async ({ data: { user } }) => {
        if (!user) router.push('/login?role=murid');
        else {
          const done = await hasCompletedLevel2Mission(supabase, 'alas');
          setMissionCompleted(done);
        }
      })
      .finally(() => setLoading(false));
  }, [router, supabase]);

  const playSound = useCallback((type) => {
    if (typeof window === 'undefined') return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!audioCtxRef.current && AudioCtx) audioCtxRef.current = new AudioCtx();
      const ctx = audioCtxRef.current;
      if (!ctx) return;
      if (ctx.state === 'suspended') ctx.resume();

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      if (type === 'pickup') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(720, now);
        osc.frequency.exponentialRampToValueAtTime(1440, now + 0.14);
        gain.gain.setValueAtTime(0.25, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.16);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.17);
      } else if (type === 'chop') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(180, now);
        osc.frequency.exponentialRampToValueAtTime(65, now + 0.18);
        gain.gain.setValueAtTime(0.32, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.21);
      } else if (type === 'success') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(523.25, now);
        osc.frequency.setValueAtTime(659.25, now + 0.1);
        osc.frequency.setValueAtTime(783.99, now + 0.2);
        gain.gain.setValueAtTime(0.25, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.4);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.42);
      }
    } catch {
      // Ignore audio restriction
    }
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  const isNearTree = (pos) => pos.x >= 39 && pos.x <= 63 && pos.y >= 61 && pos.y <= 76;

  const moveCharacter = useCallback(
    (dx, dy) => {
      if (doneRef.current) return;

      setIsWalking(true);
      if (walkStopTimerRef.current) clearTimeout(walkStopTimerRef.current);
      walkStopTimerRef.current = setTimeout(() => setIsWalking(false), 180);

      const prev = charPosRef.current;
      let nx = prev.x + dx;
      let ny = prev.y + dy;

      if (!treeClearedRef.current) {
        // Sadurunge 100%, karakter ora oleh ngliwati gambar wit ambruk (wit dadi halangan)
        nx = Math.max(18, Math.min(64, nx));
        const barrierY = getUncutTreeMinY(nx);
        if (dy < -0.04 && ny < barrierY - 0.05) {
          const nowMs = Date.now();
          if (nowMs - lastBlockToastRef.current > 3200) {
            lastBlockToastRef.current = nowMs;
            setToast({
              text: hasAxeRef.current
                ? '🪵 Wit gedhe ngalangi dalan! Tebang wit nganti 100% dhisik!'
                : '🪵 Wit gedhe ngalangi dalan! Jupuk kapak ing lemah dhisik!',
              type: 'info',
            });
          }
        }
        ny = Math.max(barrierY, Math.min(93, ny));
      } else {
        // Sawise 100%, dalan tengah wit kabukak; bagean wit kiwa & tengen tetep dadi wates
        if (prev.y >= 65.0 && prev.x < 39.0) {
          nx = Math.max(18, Math.min(64, nx));
          const leftTrunkBarrierY = getUncutTreeMinY(nx);
          ny = Math.max(leftTrunkBarrierY, Math.min(93, ny));
        } else {
          ny = Math.max(36.5, Math.min(93, ny));
          if (ny < 65.0) {
            const [minCorridorX, maxCorridorX] = getCutCorridorBoundsX(ny);
            nx = Math.max(minCorridorX, Math.min(maxCorridorX, nx));
          } else {
            nx = Math.max(18, Math.min(64, nx));
          }
        }
      }

      const actualDx = nx - prev.x;
      if (actualDx < -0.02 || dx < -0.04) setFacingLeft(true);
      else if (actualDx > 0.02 || dx > 0.04) setFacingLeft(false);

      const nextPos = { x: nx, y: ny };
      charPosRef.current = nextPos;
      setCharPos(nextPos);

      if (!hasAxeRef.current && nx >= 37 && nx <= 54 && ny >= 68 && ny <= 89) {
        hasAxeRef.current = true;
        setHasAxe(true);
        playSound('pickup');
        setToast({ text: '🪓 Kapak dijupuk! Maju menyang ngarep wit gedhe!', type: 'success' });
      }

      // Sawise wit ditebang 100%, mlaku ngliwati tengah wit nganti mentok pucuk dalan alas sadurunge pindah!
      if (treeClearedRef.current && !doneRef.current && ny <= 37.5) {
        doneRef.current = true;
        analogRef.current = { x: 0, y: 0, active: false };
        setIsWalking(false);
        playSound('success');
        recordLevel2Mission(supabase, 'alas');
        router.push('/level2/kali');
      }
    },
    [playSound, router, supabase]
  );

  const swingAxe = useCallback(() => {
    if (doneRef.current || treeClearedRef.current) return;
    if (!hasAxeRef.current) {
      setToast({ text: '⚠️ Jupuk kapak ing lemah dhisik!', type: 'info' });
      return;
    }
    if (!isNearTree(charPosRef.current)) {
      setToast({ text: '⚠️ Cedhaki ngarep wit gedhe kanggo ngayunake kapak!', type: 'info' });
      return;
    }

    setIsChopping(true);
    playSound('chop');
    setTimeout(() => setIsChopping(false), 280);

    const batchId = Date.now();
    const newChips = Array.from({ length: 6 }, (_, i) => ({
      id: `${batchId}-${i}`,
      dx: (Math.random() - 0.5) * 70,
      dy: -(Math.random() * 45 + 15),
      rot: Math.random() * 360,
    }));
    setWoodChips((prev) => [...prev.slice(-10), ...newChips]);

    const nextProgress = Math.min(100, chopProgressRef.current + 25);
    chopProgressRef.current = nextProgress;
    setChopProgress(nextProgress);

    if (nextProgress >= 100 && !treeClearedRef.current) {
      treeClearedRef.current = true;
      setTreeCleared(true);
      playSound('success');
      setToast({
        text: '✨ Dalan wis kabukak! Mlaku terus nganti mentok pucuk dalan alas!',
        type: 'success',
      });
    }
  }, [playSound]);

  useEffect(() => {
    const activeKeys = new Set();
    let animFrameId = null;
    let lastTime = performance.now();

    const loop = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (!doneRef.current) {
        let ix = analogRef.current.active ? analogRef.current.x : 0;
        let iy = analogRef.current.active ? analogRef.current.y : 0;
        if (activeKeys.has('ArrowUp') || activeKeys.has('KeyW')) iy -= 1;
        if (activeKeys.has('ArrowDown') || activeKeys.has('KeyS')) iy += 1;
        if (activeKeys.has('ArrowLeft') || activeKeys.has('KeyA')) ix -= 1;
        if (activeKeys.has('ArrowRight') || activeKeys.has('KeyD')) ix += 1;

        const mag = Math.hypot(ix, iy);
        if (mag > 0.06) {
          const norm = mag > 1 ? 1 / mag : 1;
          moveCharacter(ix * norm * SPEED_X * dt, iy * norm * SPEED_Y * dt);
        }
      }
      animFrameId = requestAnimationFrame(loop);
    };

    const onKeyDown = (e) => {
      const keys = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'Enter'];
      if (!keys.includes(e.code)) return;
      e.preventDefault();
      if (e.code === 'Space' || e.code === 'Enter') {
        swingAxe();
        return;
      }
      activeKeys.add(e.code);
    };
    const onKeyUp = (e) => activeKeys.delete(e.code);

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    animFrameId = requestAnimationFrame(loop);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      if (animFrameId) cancelAnimationFrame(animFrameId);
      if (walkStopTimerRef.current) clearTimeout(walkStopTimerRef.current);
    };
  }, [moveCharacter, swingAxe]);

  if (loading) {
    return (
      <div className="w-screen h-screen bg-[#030a08] flex flex-col items-center justify-center text-yellow-400 gap-3 font-sans select-none">
        <div className="w-10 h-10 border-4 border-yellow-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm tracking-wide text-amber-200">Mbukak Alas Gunung Wilis...</p>
      </div>
    );
  }

  const bgSrc = treeCleared
    ? '/assets/level2/screen_alas_pohon_terbelah.jpg'
    : hasAxe
    ? '/assets/level2/screen_alas_tanpa_cewe_kosong.jpg'
    : '/assets/level2/screen_alas_tanpa_cewe_kapak.jpg';
  const nearTree = isNearTree(charPos);
  const depthScale = Math.max(0.38, Math.min(1.03, 0.38 + ((charPos.y - 36.5) / 52) * 0.65));

  return (
    <div className="relative w-screen h-screen bg-[#020705] text-stone-100 flex flex-col items-center justify-center overflow-hidden select-none font-sans">
      <style>{`
        @keyframes kapakSwing {
          0%   { transform: rotate(-42deg); }
          25%  { transform: rotate(-68deg); }
          60%  { transform: rotate(24deg); }
          100% { transform: rotate(-42deg); }
        }
        @keyframes woodChipFly {
          0%   { opacity: 1; transform: translate(0, 0) rotate(0deg); }
          100% { opacity: 0; transform: translate(var(--dx), var(--dy)) rotate(var(--rot)); }
        }
        .anim-chop { animation: kapakSwing 0.28s ease-in-out; }
      `}</style>

      <div className="relative w-full h-full max-w-[calc(100vh*1024/512)] max-h-[calc(100vw*512/1024)] aspect-[1024/512] overflow-hidden shadow-2xl">
        <Image
          src={bgSrc}
          alt="Alas Gunung Wilis"
          fill
          priority
          sizes="100vw"
          className="object-contain object-center"
        />
        <UnesaLogo variant="topRight" />

        {/* Navigasi Pojok Kiri Atas */}
        <div className="absolute top-2.5 left-4 z-[35] flex items-center gap-2">
          <SceneLogo variant="inline" />
          <Link
            href="/level2/mucuk"
            className="px-3 py-1.5 rounded-full bg-stone-950/85 border border-yellow-500/50 text-yellow-300 text-[10px] sm:text-xs font-bold"
          >
            ⬅ Mucuk
          </Link>
          <Link
            href="/peta"
            className="px-3 py-1.5 rounded-full bg-stone-950/85 border border-yellow-500/50 text-yellow-300 text-[10px] sm:text-xs font-bold"
          >
            🗺️ Peta
          </Link>
        </div>

        {/* Badge Petunjuk Kontrol */}
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-[35] px-3.5 py-1.5 rounded-full bg-stone-950/90 border border-yellow-400/75 shadow-xl">
          <span className="text-yellow-300 font-bold text-[10px] sm:text-xs whitespace-nowrap">
            {!hasAxe
              ? '🕹️ Analog / Panah — Mlaku jupuk kapak ing lemah!'
              : treeCleared
              ? '🚶‍♀️ Mlaku terus nganti mentok pucuk dalan alas!'
              : !nearTree
              ? '🚶 Mlaku menyang ngarep wit gedhe!'
              : '🪓 Pencet "Ayunkan Kapak!" utawa Spasi!'}
          </span>
        </div>

        {!hasAxe && (
          <div className="absolute left-[44.5%] top-[69%] -translate-x-1/2 z-20 pointer-events-none flex flex-col items-center">
            <div className="px-2.5 py-0.5 rounded-full bg-stone-950/90 border border-yellow-400 text-yellow-300 text-[9px] sm:text-[10px] font-bold shadow-lg animate-bounce whitespace-nowrap">
              ⬇ Jupuk Kapak
            </div>
          </div>
        )}

        {treeCleared && (
          <div className="absolute left-[66%] top-[34%] -translate-x-1/2 -translate-y-1/2 z-20 pointer-events-none flex flex-col items-center gap-1">
            <div className="px-3 py-0.5 rounded-full bg-emerald-950/90 border border-emerald-300 text-emerald-200 text-[9px] sm:text-[11px] font-bold shadow-lg animate-bounce whitespace-nowrap">
              🎯 Pucuk Dalan Alas
            </div>
            <div className="w-16 h-7 rounded-full border-2 border-dashed border-emerald-300/80 bg-emerald-400/15 animate-pulse" />
          </div>
        )}

        {/* Bar Tebang Pohon */}
        {!treeCleared && (
          <div className="absolute left-[58%] top-[34%] -translate-x-1/2 z-[25] flex flex-col items-center gap-1 pointer-events-none">
            <div className="bg-stone-950/90 border border-yellow-500/80 rounded-xl px-3 py-1.5 shadow-2xl min-w-[150px] sm:min-w-[190px]">
              <div className="flex items-center justify-between text-[9px] sm:text-[11px] font-bold text-yellow-300 mb-1">
                <span>🪵 Tebang Wit</span>
                <span>{chopProgress}%</span>
              </div>
              <div className="w-full h-2.5 bg-stone-800 rounded-full overflow-hidden border border-stone-700">
                <div
                  className="h-full bg-gradient-to-r from-amber-500 via-yellow-400 to-emerald-400 transition-all duration-200"
                  style={{ width: `${chopProgress}%` }}
                />
              </div>
            </div>
          </div>
        )}

        {hasAxe && !treeCleared && (
          <div
            className={`absolute left-[47%] top-[41%] w-[19%] h-[20%] rounded-3xl z-[15] pointer-events-none transition-all ${
              nearTree
                ? 'border-2 border-emerald-400/80 bg-emerald-400/10'
                : 'border border-dashed border-yellow-400/40 bg-yellow-400/5'
            }`}
          />
        )}

        {woodChips.map((chip) => (
          <div
            key={chip.id}
            className="absolute z-30 w-2.5 h-1.5 rounded-sm bg-amber-600 border border-amber-900 pointer-events-none"
            style={{
              left: `${charPos.x + (facingLeft ? -4 : 5)}%`,
              top: `${charPos.y - 14}%`,
              '--dx': `${chip.dx}px`,
              '--dy': `${chip.dy}px`,
              '--rot': `${chip.rot}deg`,
              animation: 'woodChipFly 0.8s ease-out forwards',
            }}
          />
        ))}

        {/* BUBBLE PACELATHON AWAL SCENE (SADURUNGE MAJU) */}
        <IntroSpeechBubbles
          visible={!hasMoved && !hasAxe && !treeCleared}
          onDismiss={() => setHasMoved(true)}
          left="3%"
          bottom="47%"
          width="36%"
          leftBubble={{
            speaker: 'Putri Rara Runting',
            text: 'Tenang Mbakyu, iku ana kapak. Ayo nggunakake kapak iki kanggo nugel wit iki, supaya bisa liwat.',
          }}
          rightBubble={{
            speaker: 'Putri Rara Kuning',
            text: 'Dhuh... ana wit gedhe sing ngalangi dalan. Kepriye iki dhik?',
          }}
        />

        {/* SPRITE 2D PIXEL ART LANGSUNG NYAMBUNG */}
        <div
          className="absolute z-20 pointer-events-none"
          style={{
            left: `${charPos.x}%`,
            top: `${charPos.y}%`,
            transform: `translate(-50%, -100%) scale(${depthScale})`,
            transformOrigin: 'bottom center',
          }}
        >
          <PixelRoroPair
            isWalking={isWalking}
            facingLeft={facingLeft}
            order="runting-first"
            kuningHandItem={
              hasAxe ? (
                <div
                  className={`relative w-full h-full ${isChopping ? 'anim-chop' : ''}`}
                  style={{
                    transformOrigin: '22% 27%',
                    transform: isChopping ? undefined : 'rotate(-42deg)',
                  }}
                >
                  <Image
                    src="/assets/level2/item-kapak.png"
                    alt="Kapak Wesi ing Tangan"
                    fill
                    sizes="72px"
                    className="object-contain drop-shadow-[0_3px_6px_rgba(0,0,0,0.85)]"
                  />
                </div>
              ) : null
            }
          />
        </div>

        {hasAxe && !treeCleared && (
          <button
            type="button"
            onClick={swingAxe}
            className={`absolute right-[4%] bottom-[8%] z-[35] flex items-center gap-2 px-4 py-2.5 rounded-2xl border-2 font-black text-xs sm:text-sm shadow-2xl transition-all active:scale-90 cursor-pointer ${
              nearTree
                ? 'bg-gradient-to-r from-amber-500 to-yellow-400 border-yellow-200 text-stone-950 animate-pulse'
                : 'bg-stone-900/85 border-stone-600 text-stone-400'
            }`}
          >
            <span className="text-lg">🪓</span>
            <span>{nearTree ? 'Ayunkan Kapak!' : 'Cedhaki Wit Dhisik'}</span>
          </button>
        )}

        <AnalogJoystick
          onChange={(v) => {
            analogRef.current = v;
          }}
        />

        {/* Preload kabeh tahapan background supaya pergantian 0% -> kapak -> 100% instan tanpa kedhip */}
        <div className="hidden" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/assets/level2/screen_alas_tanpa_cewe_kosong.jpg" alt="" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/assets/level2/screen_alas_pohon_terbelah.jpg" alt="" />
        </div>
      </div>

      {toast && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 max-w-md w-[90%] px-4 py-2 rounded-2xl border bg-stone-900/95 border-yellow-400 text-yellow-300 text-xs sm:text-sm font-bold shadow-2xl">
          {toast.text}
        </div>
      )}
      <MissionCompletedBanner
        isCompleted={missionCompleted}
        isReplaying={isReplaying}
        onReplay={() => setIsReplaying(true)}
        nextHref="/level2/kali"
        nextLabel="Nyebrang Kali"
      />
    </div>
  );
}
