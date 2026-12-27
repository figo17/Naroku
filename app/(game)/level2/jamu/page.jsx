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

/*
  MISI RESI DARMO (Lv 2 - Mudhun / Ngumpulake Jamu):
  Ngumpulake 4 jinis gegodhongan jamu ing alas Gunung Wilis, saben jinis cacahé 3 (0/3 -> 3/3):
  1. Godhong Tapak Liman (0/3)
  2. Godhong Sirih       (0/3)
  3. Godhong Sambiloto   (0/3)
  4. Godhong Mindi       (0/3)
  Migunakake Sprite 2D Pixel Art (PixelRoroPair) + Kontroler Analog 360° (lan klik langsung).
*/

const START_POS = { x: 35.5, y: 69.5 };
const TARGET_PER_HERB = 3;

const HERB_PLANTS = [
  {
    id: 'tapak_liman',
    name: 'Godhong Tapak Liman',
    shortName: 'Tapak Liman',
    khasiat: 'Ngudhunake benter lan ngempiske abuh gondhok.',
    hitbox: { left: '37.0%', top: '28.5%', width: '14.5%', height: '21.0%' },
    badgePos: { left: '44.2%', top: '28.5%' },
    walkX: 45.5,
    walkY: 50.5,
    pillTop: '34.5%',
    cardRowTop: '32.0%',
  },
  {
    id: 'sirih',
    name: 'Godhong Sirih',
    shortName: 'Sirih',
    khasiat: 'Ngresiki kuman ing kulit lan ngurangi gatel-gatel.',
    hitbox: { left: '53.5%', top: '44.5%', width: '14.5%', height: '22.5%' },
    badgePos: { left: '60.8%', top: '44.0%' },
    walkX: 53.2,
    walkY: 63.5,
    pillTop: '45.5%',
    cardRowTop: '43.0%',
  },
  {
    id: 'sambiloto',
    name: 'Godhong Sambiloto',
    shortName: 'Sambiloto',
    khasiat: 'Jamu pait kang mandi kanggo marasake lelara kuning.',
    hitbox: { left: '17.0%', top: '69.0%', width: '15.0%', height: '21.0%' },
    badgePos: { left: '24.5%', top: '69.0%' },
    walkX: 33.5,
    walkY: 83.5,
    pillTop: '55.5%',
    cardRowTop: '53.2%',
  },
  {
    id: 'mindi',
    name: 'Godhong Mindi',
    shortName: 'Mindi',
    khasiat: 'Marasake lelara kulit sisik lan ngresiki racun awak.',
    hitbox: { left: '46.5%', top: '69.5%', width: '13.5%', height: '19.5%' },
    badgePos: { left: '53.2%', top: '69.0%' },
    walkX: 46.5,
    walkY: 82.5,
    pillTop: '65.5%',
    cardRowTop: '63.5%',
  },
];

const INITIAL_COUNTS = {
  tapak_liman: 0,
  sirih: 0,
  sambiloto: 0,
  mindi: 0,
};

export default function Level2NgumpulakeJamuPage() {
  const router = useRouter();
  const supabase = createClient();

  const analogRef = useRef({ x: 0, y: 0, active: false });
  const autoTargetRef = useRef(null);
  const walkStopTimerRef = useRef(null);
  const audioCtxRef = useRef(null);
  const lastPickTimeRef = useRef({ tapak_liman: 0, sirih: 0, sambiloto: 0, mindi: 0 });
  const completedRef = useRef(false);
  const readyToExitRef = useRef(false);

  const [loading, setLoading] = useState(true);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [readyToExit, setReadyToExit] = useState(false);

  const [charPos, setCharPos] = useState(START_POS);
  const charPosRef = useRef(START_POS);
  const [facingLeft, setFacingLeft] = useState(false);
  const [isWalking, setIsWalking] = useState(false);

  const [counts, setCounts] = useState(INITIAL_COUNTS);
  const countsRef = useRef(INITIAL_COUNTS);
  const [floatingPops, setFloatingPops] = useState([]);
  const [toast, setToast] = useState(null);

  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [missionCompleted, setMissionCompleted] = useState(false);
  const [isReplaying, setIsReplaying] = useState(false);

  useEffect(() => {
    router.prefetch('/level2/ngolah');
    supabase.auth
      .getUser()
      .then(async ({ data: { user } }) => {
        if (!user) router.push('/login?role=murid');
        else {
          const done = await hasCompletedLevel2Mission(supabase, 'jamu');
          setMissionCompleted(done);
        }
      })
      .finally(() => setLoading(false));
  }, [router, supabase]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(t);
  }, [toast]);

  const playPickSound = useCallback((stepNum = 1) => {
    if (typeof window === 'undefined') return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!audioCtxRef.current && AudioCtx) audioCtxRef.current = new AudioCtx();
      const ctx = audioCtxRef.current;
      if (!ctx) return;
      if (ctx.state === 'suspended') ctx.resume();

      const now = ctx.currentTime;
      const baseFreq = 523.25 + stepNum * 95;
      [baseFreq, baseFreq * 1.25].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const s = now + i * 0.07;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, s);
        gain.gain.setValueAtTime(0.2, s);
        gain.gain.exponentialRampToValueAtTime(0.001, s + 0.3);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(s);
        osc.stop(s + 0.34);
      });
    } catch {
      // Ignore audio restriction
    }
  }, []);

  const playVictorySound = useCallback(() => {
    if (typeof window === 'undefined') return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!audioCtxRef.current && AudioCtx) audioCtxRef.current = new AudioCtx();
      const ctx = audioCtxRef.current;
      if (!ctx) return;
      if (ctx.state === 'suspended') ctx.resume();

      const now = ctx.currentTime;
      [523.25, 587.33, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const s = now + i * 0.12;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, s);
        gain.gain.setValueAtTime(0.24, s);
        gain.gain.exponentialRampToValueAtTime(0.001, s + 0.55);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(s);
        osc.stop(s + 0.6);
      });
    } catch {
      // Ignore audio restriction
    }
  }, []);

  const harvestHerb = useCallback(
    (plant, forceImmediate = false) => {
      const cur = countsRef.current[plant.id] || 0;
      if (cur >= TARGET_PER_HERB) {
        if (forceImmediate) {
          setToast({
            type: 'info',
            text: `✓ ${plant.name} wis jangkep (${TARGET_PER_HERB}/${TARGET_PER_HERB})! Golekana godhong liyane.`,
          });
        }
        return false;
      }

      const now = Date.now();
      const cooldown = forceImmediate ? 180 : 680;
      if (now - (lastPickTimeRef.current[plant.id] || 0) < cooldown) {
        return false;
      }
      lastPickTimeRef.current[plant.id] = now;

      const nextVal = cur + 1;
      const updated = { ...countsRef.current, [plant.id]: nextVal };
      countsRef.current = updated;
      setCounts(updated);

      playPickSound(nextVal);

      const popKey = `${plant.id}-${now}-${Math.random()}`;
      setFloatingPops((prev) => [
        ...prev,
        {
          key: popKey,
          left: plant.badgePos.left,
          top: plant.badgePos.top,
          text: `+1 ${plant.shortName} (${nextVal}/${TARGET_PER_HERB}) ✨`,
        },
      ]);
      setTimeout(() => {
        setFloatingPops((prev) => prev.filter((p) => p.key !== popKey));
      }, 1100);

      const totalPicked = Object.values(updated).reduce((acc, v) => acc + v, 0);
      if (totalPicked >= HERB_PLANTS.length * TARGET_PER_HERB && !readyToExitRef.current) {
        readyToExitRef.current = true;
        setReadyToExit(true);
        autoTargetRef.current = null;
        playVictorySound();
        setToast({
          type: 'success',
          text: '🌿 Jangkep 12 godhong jamu! Klik tombol "Bacut" kanggo ngolah jamu!',
        });
      } else if (nextVal === TARGET_PER_HERB) {
        setToast({
          type: 'success',
          text: `🌿 ${plant.name} jangkep ${TARGET_PER_HERB}/${TARGET_PER_HERB}!`,
        });
      }

      return true;
    },
    [playPickSound, playVictorySound]
  );

  const stepMovement = useCallback(
    (dx, dy, fromAuto = false) => {
      if (completedRef.current) return;

      if (dx < -0.02) setFacingLeft(true);
      else if (dx > 0.02) setFacingLeft(false);

      setIsWalking(true);
      if (walkStopTimerRef.current) clearTimeout(walkStopTimerRef.current);
      walkStopTimerRef.current = setTimeout(() => setIsWalking(false), 180);

      const prev = charPosRef.current;
      const nx = Math.max(19, Math.min(67, prev.x + dx));
      const ny = Math.max(40, Math.min(92, prev.y + dy));
      const next = { x: nx, y: ny };
      charPosRef.current = next;
      setCharPos(next);

      if (!fromAuto) {
        for (const plant of HERB_PLANTS) {
          const dist = Math.hypot(nx - plant.walkX, ny - plant.walkY);
          if (dist <= 9.2 && (countsRef.current[plant.id] || 0) < TARGET_PER_HERB) {
            harvestHerb(plant, false);
          }
        }
      }
    },
    [harvestHerb]
  );

  useEffect(() => {
    const keys = new Set();
    const map = {
      ArrowUp: [0, -1],
      KeyW: [0, -1],
      ArrowDown: [0, 1],
      KeyS: [0, 1],
      ArrowLeft: [-1, 0],
      KeyA: [-1, 0],
      ArrowRight: [1, 0],
      KeyD: [1, 0],
    };

    let raf;
    let lastTime = performance.now();
    const SPEED_X = 16.5;
    const SPEED_Y = 13.0;
    const AUTO_SPEED = 18.0;

    const loop = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (!completedRef.current) {
        let ix = analogRef.current.active ? analogRef.current.x : 0;
        let iy = analogRef.current.active ? analogRef.current.y : 0;
        keys.forEach((k) => {
          ix += map[k][0];
          iy += map[k][1];
        });

        const mag = Math.hypot(ix, iy);
        if (mag > 0.06) {
          autoTargetRef.current = null;
          const norm = mag > 1 ? 1 / mag : 1;
          stepMovement(ix * norm * SPEED_X * dt, iy * norm * SPEED_Y * dt, false);
        } else if (autoTargetRef.current) {
          const target = autoTargetRef.current;
          const cur = charPosRef.current;
          const tx = target.plant.walkX;
          const ty = target.plant.walkY;
          const vx = tx - cur.x;
          const vy = ty - cur.y;
          const dist = Math.hypot(vx, vy);

          if (dist <= 2.4) {
            harvestHerb(target.plant, true);
            autoTargetRef.current = null;
            setIsWalking(false);
          } else if (dist > 0.2) {
            const step = AUTO_SPEED * dt;
            stepMovement((vx / dist) * step, (vy / dist) * step, true);
          }
        }
      }
      raf = requestAnimationFrame(loop);
    };

    const down = (e) => {
      if (map[e.code]) {
        e.preventDefault();
        keys.add(e.code);
      } else if (e.code === 'Space' || e.code === 'Enter') {
        const cur = charPosRef.current;
        for (const plant of HERB_PLANTS) {
          if (Math.hypot(cur.x - plant.walkX, cur.y - plant.walkY) <= 12) {
            e.preventDefault();
            harvestHerb(plant, true);
            break;
          }
        }
      }
    };
    const up = (e) => keys.delete(e.code);

    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    raf = requestAnimationFrame(loop);

    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      cancelAnimationFrame(raf);
      if (walkStopTimerRef.current) clearTimeout(walkStopTimerRef.current);
    };
  }, [harvestHerb, stepMovement]);

  const handlePlantClick = (plant) => {
    if (completedRef.current) return;
    const cur = charPosRef.current;
    const dist = Math.hypot(cur.x - plant.walkX, cur.y - plant.walkY);

    if (dist <= 11.5) {
      if (plant.walkX < cur.x - 1) setFacingLeft(true);
      else if (plant.walkX > cur.x + 1) setFacingLeft(false);
      harvestHerb(plant, true);
    } else {
      autoTargetRef.current = { plant };
    }
  };

  const handleBacut = () => {
    const total = Object.values(countsRef.current).reduce((a, b) => a + b, 0);
    const targetTotal = HERB_PLANTS.length * TARGET_PER_HERB;
    if (total < targetTotal) {
      const missing = HERB_PLANTS.filter((p) => (countsRef.current[p.id] || 0) < TARGET_PER_HERB)
        .map((p) => `${p.shortName} (${countsRef.current[p.id] || 0}/3)`)
        .join(', ');
      setToast({
        type: 'info',
        text: `🌿 Godhong durung jangkep (${total}/${targetTotal})! Isih kurang: ${missing}`,
      });
      return;
    }
    completedRef.current = true;
    playVictorySound();
    recordLevel2Mission(supabase, 'jamu');
    router.push('/level2/ngolah');
  };

  const handleReset = () => {
    completedRef.current = false;
    readyToExitRef.current = false;
    setReadyToExit(false);
    autoTargetRef.current = null;
    analogRef.current = { x: 0, y: 0, active: false };
    countsRef.current = { ...INITIAL_COUNTS };
    setCounts({ ...INITIAL_COUNTS });
    charPosRef.current = START_POS;
    setCharPos(START_POS);
    setFacingLeft(false);
    setIsWalking(false);
    setShowSuccessModal(false);
    setToast({
      type: 'info',
      text: '🔄 Tantangan dibaleni! Kumpulna maneh 3 lembar kanggo saben godhong jamu.',
    });
  };

  if (loading) {
    return (
      <div className="w-screen h-screen bg-[#06150b] flex flex-col items-center justify-center text-yellow-400 gap-3 font-sans select-none">
        <div className="w-10 h-10 border-4 border-yellow-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm tracking-wide text-amber-200">Mbukak Alas Gegodhongan Jamu...</p>
      </div>
    );
  }

  const totalCollected = Object.values(counts).reduce((a, b) => a + b, 0);
  const totalTarget = HERB_PLANTS.length * TARGET_PER_HERB;
  const depthScale = Math.max(0.58, Math.min(1.0, 0.58 + ((charPos.y - 40) / 52) * 0.42));

  return (
    <div className="relative w-screen h-screen bg-[#06150b] text-stone-100 flex items-center justify-center overflow-hidden select-none font-sans">
      {/* Container 16:9 (1280 x 720) */}
      <div className="relative w-full h-full max-w-[calc(100vh*16/9)] max-h-[calc(100vw*9/16)] aspect-[16/9] overflow-hidden shadow-2xl select-none">
        <Image
          src="/assets/level2/screen_jamu_mudhun.jpg"
          alt="Lv 2 – Ngumpulake Jamu ing Alas Gunung Wilis"
          fill
          priority
          sizes="100vw"
          className="object-contain object-center"
        />

        {/* ========================================================
            TOP NAVBAR HITBOXES (UNIFIED 16:9 HEADER)
           ======================================================== */}
        <Link
          href="/beranda"
          title="Rara Kuning - Bali menyang Beranda"
          className="absolute left-[1.5%] top-[0.5%] w-[28.0%] h-[8.5%] rounded-md bg-transparent hover:bg-yellow-400/10 cursor-pointer z-30"
        />
        <Link
          href="/beranda"
          title="Menu"
          className="absolute left-[33.0%] top-[1.5%] w-[6.2%] h-[6.5%] rounded-md bg-transparent hover:bg-yellow-400/15 cursor-pointer z-30"
        />
        <Link
          href="/cptp"
          title="CP/TP"
          className="absolute left-[42.8%] top-[1.5%] w-[7.0%] h-[6.5%] rounded-md bg-transparent hover:bg-yellow-400/15 cursor-pointer z-30"
        />
        <Link
          href="/profile"
          title="Profil Murid"
          className="absolute left-[53.2%] top-[1.5%] w-[11.2%] h-[6.5%] rounded-md bg-transparent hover:bg-yellow-400/15 cursor-pointer z-30"
        />
        <Link
          href="/pengembang"
          title="Profil Pengembang"
          className="absolute left-[67.8%] top-[1.5%] w-[16.8%] h-[6.5%] rounded-md bg-transparent hover:bg-yellow-400/15 cursor-pointer z-30"
        />
        <button
          type="button"
          onClick={() => setAudioPlaying((p) => !p)}
          title={audioPlaying ? 'Pateni Swara' : 'Uripake Swara'}
          className="absolute left-[93.4%] top-[0.8%] w-[4.4%] h-[7.6%] rounded-full bg-transparent hover:bg-yellow-400/20 cursor-pointer z-30 flex items-center justify-center"
        >
          {audioPlaying && (
            <span className="w-2.5 h-2.5 rounded-full bg-yellow-400 animate-ping opacity-80" />
          )}
          <span className="sr-only">Audio</span>
        </button>

        {/* Status Progres Total */}
        <div className="absolute left-[45.5%] top-[19.8%] -translate-x-1/2 z-30 px-3 py-1 rounded-full bg-stone-950/85 border border-yellow-400/75 text-yellow-200 text-[10px] sm:text-xs font-bold shadow-lg flex items-center gap-1.5 whitespace-nowrap">
          <span>🍃</span>
          <span>
            Jamu Kakumpul: <strong className="text-yellow-300">{totalCollected}/{totalTarget}</strong>
          </span>
        </div>

        {/* ========================================================
            4 TANAMAN HERBAL INTERAKTIF ING ALAS
           ======================================================== */}
        {HERB_PLANTS.map((plant) => {
          const count = counts[plant.id] || 0;
          const isDone = count >= TARGET_PER_HERB;

          return (
            <React.Fragment key={plant.id}>
              <div
                style={{ left: plant.badgePos.left, top: plant.badgePos.top }}
                className={`absolute -translate-x-1/2 -translate-y-full z-25 pointer-events-none px-2 py-0.5 rounded-full border text-[9px] sm:text-[11px] font-extrabold shadow-md whitespace-nowrap transition-all ${
                  isDone
                    ? 'bg-emerald-950/95 border-emerald-400 text-emerald-200'
                    : count > 0
                    ? 'bg-amber-950/95 border-yellow-300 text-yellow-200 animate-bounce'
                    : 'bg-stone-950/85 border-amber-400/70 text-amber-100'
                }`}
              >
                {isDone ? `✓ ${plant.shortName} (3/3)` : `🌿 ${plant.shortName} ${count}/${TARGET_PER_HERB}`}
              </div>

              <button
                type="button"
                onClick={() => handlePlantClick(plant)}
                style={plant.hitbox}
                title={
                  isDone
                    ? `${plant.name} wis jangkep (3/3)`
                    : `Tutul utawa cedhaki nganggo Analog kanggo methik ${plant.name} (${count}/3)`
                }
                className={`absolute rounded-3xl z-20 cursor-pointer transition-all ${
                  isDone
                    ? 'bg-emerald-500/10 ring-2 ring-emerald-400/70'
                    : 'hover:bg-yellow-300/15 hover:ring-2 hover:ring-yellow-300/80 active:scale-95'
                }`}
              >
                <span className="sr-only">{plant.name}</span>
              </button>
            </React.Fragment>
          );
        })}

        {/* ========================================================
            PANEL KANAN (DHAPTAR GODHONG): LIVE COUNTER 0/3 -> 3/3
           ======================================================== */}
        {HERB_PLANTS.map((plant) => {
          const count = counts[plant.id] || 0;
          const isDone = count >= TARGET_PER_HERB;

          return (
            <React.Fragment key={`panel-${plant.id}`}>
              <button
                type="button"
                onClick={() => handlePlantClick(plant)}
                style={{ top: plant.cardRowTop }}
                title={`${plant.name} (${count}/${TARGET_PER_HERB}) — ${plant.khasiat}`}
                className="absolute left-[73.5%] w-[23.0%] h-[9.5%] rounded-xl bg-transparent hover:bg-amber-400/10 cursor-pointer z-25 transition-all"
              >
                <span className="sr-only">{plant.name}</span>
              </button>

              <div
                style={{ top: plant.pillTop }}
                className={`absolute left-[90.3%] w-[5.5%] h-[4.6%] rounded-full z-30 pointer-events-none flex items-center justify-center font-sans font-extrabold text-[9px] sm:text-[11px] md:text-xs tracking-tight shadow-inner transition-colors ${
                  isDone
                    ? 'bg-emerald-800 border border-emerald-300 text-emerald-100 shadow-[0_0_10px_rgba(52,211,153,0.65)]'
                    : count > 0
                    ? 'bg-amber-800 border border-yellow-300 text-yellow-200'
                    : 'bg-[#56380a] text-[#fef3c7]'
                }`}
              >
                {count} / {TARGET_PER_HERB}
              </div>
            </React.Fragment>
          );
        })}

        {/* Tombol Bacut (tengen ngisor ing panel Dhaptar Godhong) */}
        <button
          type="button"
          onClick={handleBacut}
          title={readyToExit ? 'Bacut Ngolah Jamu' : `Kumpulake godhong dhisik (${totalCollected}/${totalTarget})`}
          className={`absolute left-[75.0%] top-[74.5%] w-[20.6%] h-[9.8%] rounded-full z-30 cursor-pointer transition-all ${
            readyToExit
              ? 'bg-yellow-300/20 ring-4 ring-yellow-300 shadow-[0_0_24px_rgba(250,204,21,0.8)] animate-pulse'
              : 'bg-transparent hover:bg-yellow-300/15'
          }`}
        >
          <span className="sr-only">Bacut Ngolah Jamu</span>
        </button>

        {/* Floating +1 Pop-up Effects */}
        {floatingPops.map((pop) => (
          <div
            key={pop.key}
            style={{ left: pop.left, top: pop.top }}
            className="absolute -translate-x-1/2 -translate-y-6 z-40 pointer-events-none px-2.5 py-1 rounded-full bg-emerald-950/95 border border-emerald-300 text-emerald-200 text-[10px] sm:text-xs font-black shadow-xl animate-bounce whitespace-nowrap"
          >
            {pop.text}
          </div>
        ))}

        {/* ========================================================
            SPRITE 2D PIXEL ART RARA KUNING & RARA RUNTING
           ======================================================== */}
        <div
          className="absolute z-30 pointer-events-none"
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
            heightCss="clamp(60px, 16.5vh, 118px)"
          />
        </div>

        {/* ========================================================
            EMULATOR KONTROLER ANALOG 360° (NUTUPI D-PAD STATIS)
           ======================================================== */}
        <AnalogJoystick
          disabled={showSuccessModal}
          className="absolute left-[1.6%] bottom-[4.6%] w-[14.2%] h-[25.0%] min-w-[78px] min-h-[78px] z-40"
          onChange={(v) => {
            analogRef.current = v;
          }}
        />

        {/* Navigasi Cilik Bali menyang Dhawuhe Resi Darmo */}
        <div className="absolute bottom-2.5 right-4 z-35 flex items-center gap-2">
          <Link
            href="/level2/mudhun"
            className="px-3 py-1.5 rounded-full bg-stone-950/85 hover:bg-stone-900 border border-yellow-500/50 text-yellow-300 text-[10px] sm:text-xs font-bold shadow-md"
          >
            ⬅ Tantangan Resi Darmo
          </Link>
        </div>
      </div>

      {/* Toast Feedback */}
      {toast && (
        <div
          className={`fixed top-4 left-1/2 -translate-x-1/2 z-50 max-w-md w-[90%] px-4 py-2.5 rounded-2xl border shadow-2xl backdrop-blur-md text-xs sm:text-sm font-bold ${
            toast.type === 'success'
              ? 'bg-emerald-950/95 border-emerald-400 text-emerald-200'
              : 'bg-stone-950/95 border-yellow-400 text-yellow-200'
          }`}
        >
          {toast.text}
        </div>
      )}

      {/* Modal Rampung Ngumpulake 12 Gegodhongan Jamu */}
      {showSuccessModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/85 backdrop-blur-md font-sans">
          <div className="relative max-w-md w-full bg-stone-900 border-2 border-yellow-500/90 rounded-2xl p-6 shadow-2xl text-stone-100 text-center space-y-4">
            <div className="w-16 h-16 mx-auto rounded-full bg-emerald-500/20 border-2 border-emerald-400 flex items-center justify-center text-3xl shadow-lg animate-bounce">
              🍵
            </div>
            <h3 className="text-xl font-serif font-black text-yellow-400">
              Jangkep! Gegodhongan Jamu Kasil Dikumpulake!
            </h3>
            <p className="text-xs sm:text-sm text-stone-300 leading-relaxed font-serif">
              Alhamdulillah! Rara Kuning lan Rara Runting wis kasil ngumpulake kabeh gegodhongan miturut dhawuhe <strong>Resi Darmo</strong> kanggo diracik dadi jamu usada:
            </p>
            <div className="grid grid-cols-2 gap-2 text-left text-xs bg-stone-950/80 p-3 rounded-xl border border-emerald-500/40">
              {HERB_PLANTS.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-950/50 border border-emerald-500/40 text-emerald-200"
                >
                  <span className="truncate font-semibold">✓ {p.shortName}</span>
                  <span className="font-mono font-bold text-yellow-300">3/3</span>
                </div>
              ))}
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5 justify-center pt-1">
              <button
                type="button"
                onClick={handleReset}
                className="px-4 py-2.5 rounded-xl bg-stone-800 hover:bg-stone-700 border border-stone-600 text-stone-300 text-xs font-bold cursor-pointer"
              >
                Baleni 🔄
              </button>
              <Link
                href="/level2/ngolah"
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-yellow-500 to-amber-500 hover:from-yellow-400 hover:to-amber-400 text-stone-950 font-black text-xs sm:text-sm shadow-lg"
              >
                🍵 Lanjut Ngolah Jamu →
              </Link>
            </div>
          </div>
        </div>
      )}

      <MissionCompletedBanner
        isCompleted={missionCompleted}
        isReplaying={isReplaying}
        onReplay={() => setIsReplaying(true)}
        nextHref="/level2/ngolah"
        nextLabel="Ngolah Jamu"
      />
    </div>
  );
}
