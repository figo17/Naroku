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

const START_POS = { x: 22, y: 88 };
const SPEED_X = 16.5;
const SPEED_Y = 13.0;

const PILE = [
  { left: 42, top: 69 },
  { left: 48, top: 74 },
  { left: 54, top: 79 },
];
const SLOTS = [
  { left: 54, top: 49 },
  { left: 63, top: 51 },
  { left: 72, top: 53 },
];
const CLIFF_EDGE_ZONE = { minX: 43, maxX: 62, minY: 42, maxY: 60 };
const PILE_PICKUP_ZONE = { minX: 35, maxX: 59, minY: 62, maxY: 92 };

export default function Level2PringPage() {
  const router = useRouter();
  const supabase = createClient();
  const analogRef = useRef({ x: 0, y: 0, active: false });
  const walkStopTimerRef = useRef(null);
  const doneRef = useRef(false);

  const [loading, setLoading] = useState(true);
  const [stage, setStage] = useState('walk');
  const stageRef = useRef('walk');
  const [charPos, setCharPos] = useState(START_POS);
  const charPosRef = useRef(START_POS);
  const [facingLeft, setFacingLeft] = useState(false);
  const [isWalking, setIsWalking] = useState(false);
  const [hasMoved, setHasMoved] = useState(false);
  const [placed, setPlaced] = useState([false, false, false]);
  const [carryingIdx, setCarryingIdx] = useState(null);
  const placedRef = useRef([false, false, false]);
  const carryingIdxRef = useRef(null);

  useEffect(() => {
    placedRef.current = placed;
  }, [placed]);
  useEffect(() => {
    carryingIdxRef.current = carryingIdx;
  }, [carryingIdx]);

  useEffect(() => {
    if (isWalking) setHasMoved(true);
  }, [isWalking]);
  const [toast, setToast] = useState(null);
  const [missionCompleted, setMissionCompleted] = useState(false);
  const [isReplaying, setIsReplaying] = useState(false);

  const goStage = useCallback((s) => {
    stageRef.current = s;
    setStage(s);
  }, []);

  useEffect(() => {
    router.prefetch('/level2/kembang');
    supabase.auth
      .getUser()
      .then(async ({ data: { user } }) => {
        if (!user) router.push('/login?role=murid');
        else {
          const done = await hasCompletedLevel2Mission(supabase, 'pring');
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

  const stopAnalog = useCallback(() => {
    analogRef.current = { x: 0, y: 0, active: false };
  }, []);

  const pickupBamboo = useCallback(
    (idx) => {
      if (carryingIdxRef.current !== null) return;
      const targetIdx =
        idx !== undefined && !placedRef.current[idx]
          ? idx
          : placedRef.current.findIndex((p) => !p);
      if (targetIdx === -1) return;

      carryingIdxRef.current = targetIdx;
      setCarryingIdx(targetIdx);
      if (stageRef.current === 'walk') {
        goStage('carry');
      }
      setToast({
        type: 'info',
        text: `🪵 Pring wis digawa! Gawa menyang bibir tebing kanggo dipasang (${placedRef.current.filter(Boolean).length}/3).`,
      });
    },
    [goStage]
  );

  const placeBambooAtCliff = useCallback(() => {
    const idx = carryingIdxRef.current;
    if (idx === null || placedRef.current[idx]) return;

    const next = placedRef.current.map((p, j) => p || j === idx);
    placedRef.current = next;
    setPlaced(next);
    carryingIdxRef.current = null;
    setCarryingIdx(null);

    const count = next.filter(Boolean).length;
    if (count >= 3) {
      goStage('bridge');
      setToast({
        type: 'success',
        text: '🌉 Kreteg pring wis dadi! Mlaku nyebrang nganti mentok seberang tengen!',
      });
    } else {
      setToast({
        type: 'success',
        text: `✅ Pring ${count}/3 dipasang ing bibir tebing! Jupuk pring sabanjure!`,
      });
    }
  }, [goStage]);

  const moveCharacter = useCallback(
    (dx, dy) => {
      if (doneRef.current) return;
      const s = stageRef.current;
      if (s !== 'walk' && s !== 'carry' && s !== 'bridge') return;

      if (dx < -0.02) setFacingLeft(true);
      else if (dx > 0.02) setFacingLeft(false);
      setIsWalking(true);
      if (walkStopTimerRef.current) clearTimeout(walkStopTimerRef.current);
      walkStopTimerRef.current = setTimeout(() => setIsWalking(false), 180);

      const prev = charPosRef.current;
      const nx = Math.max(10, Math.min(s === 'bridge' ? 98.5 : 60, prev.x + dx));
      let ny = Math.max(44, Math.min(95, prev.y + dy));

      // Nalika mlaku ing ndhuwur kreteg pring (x >= 43), tuntun pijakan sikil pas ing glugu pring nganti seberang
      if (s === 'bridge' && nx >= 43) {
        const bridgeDeckY = 53.5 + Math.sin(((Math.min(96, nx) - 43) / 53) * Math.PI) * 3.2;
        ny = prev.x < 43 ? bridgeDeckY : ny * 0.72 + bridgeDeckY * 0.28;
      }

      charPosRef.current = { x: nx, y: ny };
      setCharPos({ x: nx, y: ny });

      if (
        s === 'walk' &&
        nx >= PILE_PICKUP_ZONE.minX &&
        nx <= PILE_PICKUP_ZONE.maxX &&
        ny >= PILE_PICKUP_ZONE.minY &&
        ny <= PILE_PICKUP_ZONE.maxY
      ) {
        pickupBamboo(0);
      } else if (s === 'carry') {
        if (
          carryingIdxRef.current === null &&
          nx >= PILE_PICKUP_ZONE.minX &&
          nx <= PILE_PICKUP_ZONE.maxX &&
          ny >= PILE_PICKUP_ZONE.minY &&
          ny <= PILE_PICKUP_ZONE.maxY
        ) {
          pickupBamboo();
        } else if (
          carryingIdxRef.current !== null &&
          nx >= CLIFF_EDGE_ZONE.minX &&
          nx <= CLIFF_EDGE_ZONE.maxX &&
          ny >= CLIFF_EDGE_ZONE.minY &&
          ny <= CLIFF_EDGE_ZONE.maxY
        ) {
          placeBambooAtCliff();
        }
      } else if (s === 'bridge' && nx >= 96.0 && !doneRef.current) {
        doneRef.current = true;
        stopAnalog();
        setIsWalking(false);
        recordLevel2Mission(supabase, 'pring');
        router.push('/level2/kembang');
      }
    },
    [pickupBamboo, placeBambooAtCliff, router, stopAnalog, supabase]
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

    const loop = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (!doneRef.current) {
        let ix = analogRef.current.active ? analogRef.current.x : 0;
        let iy = analogRef.current.active ? analogRef.current.y : 0;
        keys.forEach((k) => {
          ix += map[k][0];
          iy += map[k][1];
        });
        const mag = Math.hypot(ix, iy);
        if (mag > 0.06) {
          const norm = mag > 1 ? 1 / mag : 1;
          moveCharacter(ix * norm * SPEED_X * dt, iy * norm * SPEED_Y * dt);
        }
      }
      raf = requestAnimationFrame(loop);
    };
    const down = (e) => {
      if (map[e.code]) {
        e.preventDefault();
        keys.add(e.code);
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
  }, [moveCharacter]);

  if (loading) {
    return (
      <div className="w-screen h-screen bg-[#04120a] flex flex-col items-center justify-center text-yellow-400 gap-3 font-sans select-none">
        <div className="w-10 h-10 border-4 border-yellow-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-amber-200">Mbukak Kreteg Pring...</p>
      </div>
    );
  }

  const depthScale =
    stage === 'bridge' && charPos.x >= 43
      ? 0.76
      : Math.max(0.72, Math.min(1.05, 0.72 + ((charPos.y - 44) / 51) * 0.33));

  return (
    <div className="relative w-screen h-screen bg-[#04120a] text-stone-100 flex items-center justify-center overflow-hidden select-none font-sans">
      <div className="relative w-full h-full max-w-[calc(100vh*1024/571)] max-h-[calc(100vw*571/1024)] aspect-[1024/571] overflow-hidden shadow-2xl">
        <Image
          src="/assets/level2/screen_pring_tanpa_cewe.jpg"
          alt="Jurang Gunung Wilis - Pring"
          fill
          priority
          sizes="100vw"
          className={`object-contain object-center ${stage === 'walk' ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        />
        <Image
          src="/assets/level2/screen_pring_kosong.jpg"
          alt="Jurang Gunung Wilis - Gawa lan Pasang Pring"
          fill
          priority
          sizes="100vw"
          className={`object-contain object-center transition-opacity duration-300 ${
            stage === 'carry' ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        />
        <Image
          src="/assets/level2/screen_pring_jembatan.jpg"
          alt="Jurang Gunung Wilis - Kreteg Pring"
          fill
          priority
          sizes="100vw"
          className={`object-contain object-center ${stage === 'bridge' ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        />

        {/* Navigasi */}
        <div className="absolute top-2.5 left-4 z-40 flex items-center gap-2">
          <SceneLogo variant="inline" />
          <Link
            href="/level2/macan"
            className="px-3 py-1.5 rounded-full bg-stone-950/85 border border-yellow-500/50 text-yellow-300 text-[10px] sm:text-xs font-bold"
          >
            ⬅ Alas Macan
          </Link>
          <Link
            href="/peta"
            className="px-3 py-1.5 rounded-full bg-stone-950/85 border border-yellow-500/50 text-yellow-300 text-[10px] sm:text-xs font-bold"
          >
            🗺️ Peta
          </Link>
        </div>

        {/* Petunjuk */}
        <div className="absolute top-2.5 right-4 z-40 flex items-center gap-2">
          <div className="px-3.5 py-1.5 rounded-full bg-stone-950/90 border border-amber-400/80 text-amber-300 font-bold text-[10px] sm:text-xs">
            {stage === 'walk' && '🚶 Cedhaki tumpukan pring kanggo njupuk!'}
            {stage === 'carry' &&
              carryingIdx === null &&
              `🎋 Jupuk pring saka tumpukan (${placed.filter(Boolean).length}/3)`}
            {stage === 'carry' &&
              carryingIdx !== null &&
              `🪵 Gawa pring menyang bibir tebing (${placed.filter(Boolean).length}/3)`}
            {stage === 'bridge' && '🌉 Nyebrang kreteg nganti mentok seberang tengen!'}
          </div>
          <UnesaLogo variant="inline" />
        </div>

        {/* Walk: Hitbox bantuan klik langsung ing tumpukan pring */}
        {stage === 'walk' && (
          <button
            type="button"
            onClick={() => {
              charPosRef.current = { x: 40, y: 76 };
              setCharPos({ x: 40, y: 76 });
              pickupBamboo(0);
            }}
            title="Jupuk pring saka tumpukan"
            className="absolute left-[38%] top-[56%] w-[21%] h-[31%] rounded-3xl z-20 cursor-pointer hover:bg-amber-400/15 transition-all"
          >
            <span className="sr-only">Jupuk Pring</span>
          </button>
        )}

        {/* Carry: Tumpukan pring sing durung dijupuk & durung dipasang */}
        {stage === 'carry' &&
          PILE.map((p, i) => {
            if (placed[i] || carryingIdx === i) return null;
            const canPick = carryingIdx === null;
            return (
              <button
                key={`pile-${i}`}
                type="button"
                onClick={() => {
                  if (!canPick) return;
                  charPosRef.current = { x: p.left - 3, y: p.top + 6 };
                  setCharPos({ x: p.left - 3, y: p.top + 6 });
                  pickupBamboo(i);
                }}
                disabled={!canPick}
                title={canPick ? 'Jupuk pring iki' : 'Pasang dhisik pring sing digawa ing bibir tebing!'}
                className={`absolute z-20 -translate-x-1/2 -translate-y-1/2 transition-all duration-300 ${
                  canPick
                    ? 'cursor-pointer hover:scale-110 animate-pulse'
                    : 'opacity-70 cursor-default'
                }`}
                style={{
                  left: `${p.left}%`,
                  top: `${p.top}%`,
                  width: '10vw',
                  maxWidth: 118,
                  minWidth: 56,
                  aspectRatio: '669/373',
                }}
              >
                <Image
                  src="/assets/level2/item-pring.png"
                  alt={`Pring ${i + 1}`}
                  fill
                  sizes="118px"
                  className="object-contain drop-shadow-[0_6px_10px_rgba(0,0,0,0.75)]"
                />
              </button>
            );
          })}

        {/* Carry: Pring sing wis dipasang ing bibir tebing */}
        {stage === 'carry' &&
          SLOTS.map((slot, i) => {
            if (!placed[i]) return null;
            return (
              <div
                key={`slot-${i}`}
                className="absolute z-[18] -translate-x-1/2 -translate-y-1/2 pointer-events-none transition-all duration-300"
                style={{
                  left: `${slot.left}%`,
                  top: `${slot.top}%`,
                  width: '11.5vw',
                  maxWidth: 136,
                  minWidth: 64,
                  aspectRatio: '669/373',
                }}
              >
                <Image
                  src="/assets/level2/item-pring.png"
                  alt={`Pring terpasang ${i + 1}`}
                  fill
                  sizes="136px"
                  className="object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.85)]"
                />
              </div>
            );
          })}

        {/* Carry: Target bibir tebing nalika lagi nggawa pring */}
        {stage === 'carry' && carryingIdx !== null && (
          <button
            type="button"
            onClick={() => {
              charPosRef.current = { x: 47, y: 55 };
              setCharPos({ x: 47, y: 55 });
              placeBambooAtCliff();
            }}
            title="Pasang pring ing bibir tebing"
            className="absolute left-[54%] top-[51%] -translate-x-1/2 -translate-y-1/2 z-30 flex flex-col items-center gap-1 cursor-pointer group"
          >
            <span className="px-2.5 py-0.5 rounded-full bg-amber-950/95 border border-yellow-300 text-yellow-200 text-[9px] sm:text-[11px] font-bold shadow-xl animate-bounce whitespace-nowrap">
              ⬇ Pasang ing Bibir Tebing
            </span>
            <span className="w-20 h-11 rounded-full border-2 border-dashed border-yellow-300/90 bg-yellow-400/20 group-hover:bg-yellow-400/35 animate-pulse" />
          </button>
        )}

        {/* Zona tujuan seberang kreteg (mentok tengen) */}
        {stage === 'bridge' && (
          <div className="absolute left-[93%] top-[47%] -translate-x-1/2 -translate-y-1/2 z-20 pointer-events-none flex flex-col items-center gap-1">
            <div className="px-2.5 py-0.5 rounded-full bg-emerald-950/90 border border-emerald-300 text-emerald-200 text-[9px] sm:text-[10px] font-bold animate-bounce whitespace-nowrap">
              🎯 Seberang➡
            </div>
            <div className="w-12 h-8 rounded-full border-2 border-dashed border-emerald-300/80 bg-emerald-400/15 animate-pulse" />
          </div>
        )}

        {/* BUBBLE PACELATHON AWAL SCENE (SADURUNGE MAJU) */}
        <IntroSpeechBubbles
          visible={!hasMoved && stage === 'walk'}
          onDismiss={() => setHasMoved(true)}
          left="3%"
          bottom="40%"
          width="34%"
          leftBubble={{
            speaker: 'Putri Rara Runting',
            text: 'Mbakyu ati-ati... jurang iki jeru banget lho!',
          }}
          rightBubble={{
            speaker: 'Putri Rara Kuning',
            text: 'Iya Dhik, nanging awakdhewe kudu nata pring iki supaya bisa nyebrang.',
          }}
        />

        {/* Sprite karakter 2D Pixel Art aktif wiwit awal */}
        <div
          className="absolute z-[25] pointer-events-none"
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
            kuningHandItem={
              carryingIdx !== null ? (
                <div className="relative w-full h-full">
                  <Image
                    src="/assets/level2/item-pring.png"
                    alt="Pring sing digawa"
                    fill
                    sizes="96px"
                    className="object-contain drop-shadow-[0_4px_8px_rgba(0,0,0,0.85)]"
                  />
                </div>
              ) : null
            }
            kuningHandItemStyle={{
              width: '148%',
              aspectRatio: '669 / 373',
              transform: 'translate(-45%, -55%) rotate(-8deg)',
              zIndex: 3,
            }}
          />
        </div>

        {/* Analog Kontroler */}
        <AnalogJoystick
          onChange={(v) => {
            analogRef.current = v;
          }}
        />
      </div>

      {toast && (
        <div
          className={`fixed bottom-4 left-1/2 -translate-x-1/2 z-50 max-w-md w-[90%] px-4 py-2.5 rounded-2xl border text-xs sm:text-sm font-bold ${
            toast.type === 'success'
              ? 'bg-emerald-950/95 border-emerald-400 text-emerald-200'
              : 'bg-stone-900/95 border-yellow-400 text-yellow-300'
          }`}
        >
          {toast.text}
        </div>
      )}
      <MissionCompletedBanner
        isCompleted={missionCompleted}
        isReplaying={isReplaying}
        onReplay={() => setIsReplaying(true)}
        nextHref="/level2/kembang"
        nextLabel="Kembang Pusaka"
      />
    </div>
  );
}
