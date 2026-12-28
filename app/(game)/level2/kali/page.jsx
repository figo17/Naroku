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

const START_POS = { x: 24, y: 60 };
const WALK_SPEED_X = 18.0; // % / detik
const WALK_SPEED_Y = 22.0; // % / detik
const CROSS_SPEED = 16.0;  // % / detik (alon nyebrang nganti mentok tengen)

// 3 batang kayu interaktif: log1 & log3 di tepi kiri, log2 di seberang kanan (kebuka setelah 2 kayu dirakit!)
const LOGS = [
  {
    id: 'log1',
    label: 'Kayu 1',
    side: 'left',
    left: '33.0%',
    top: '29.2%',
    width: '14.5%',
    height: '12.0%',
    rotate: 11,
    walkX: 40.2,
    walkY: 42.0,
  },
  {
    id: 'log3',
    label: 'Kayu 2',
    side: 'left',
    left: '39.0%',
    top: '78.2%',
    width: '14.8%',
    height: '14.2%',
    rotate: 14,
    walkX: 46.2,
    walkY: 82.0,
  },
  {
    id: 'log2',
    label: 'Kayu Seberang',
    side: 'right',
    left: '65.5%',
    top: '44.5%',
    width: '18.5%',
    height: '13.5%',
    rotate: 8,
    walkX: 75.5,
    walkY: 56.5,
  },
];

// Titik tepi sungai tempat menempel kayu
const RIVER_DROP = { x: 47.5, y: 56.0 };

function bridgePathY(x) {
  if (x <= 50) return 56;
  if (x <= 72) return 56 - Math.sin(((x - 50) / 22) * Math.PI) * 3.0;
  return 56 + ((x - 72) / 26) * 2.5;
}

export default function Level2KaliJembatanPage() {
  const router = useRouter();
  const supabase = createClient();
  const doneRef = useRef(false);
  const analogRef = useRef({ x: 0, y: 0, active: false });
  const keysRef = useRef(new Set());
  const walkStopRef = useRef(null);
  const autoTargetRef = useRef(null);

  const posRef = useRef({ ...START_POS });
  const carriedRef = useRef(null);
  const placedRef = useRef([]);

  const [loading, setLoading] = useState(true);
  const [charPos, setCharPos] = useState(START_POS);
  const [facingLeft, setFacingLeft] = useState(false);
  const [isWalking, setIsWalking] = useState(false);

  const [carriedLog, setCarriedLog] = useState(null); // logId | null
  const [placedLogs, setPlacedLogs] = useState([]);   // [logId, ...]
  const [isCrossing, setIsCrossing] = useState(false);
  const [introDismissed, setIntroDismissed] = useState(false);
  const [toast, setToast] = useState(null);
  const [missionCompleted, setMissionCompleted] = useState(false);
  const [isReplaying, setIsReplaying] = useState(false);

  useEffect(() => {
    router.prefetch('/level2/jurang');
    supabase.auth
      .getUser()
      .then(async ({ data: { user } }) => {
        if (!user) router.push('/login?role=murid');
        else {
          const done = await hasCompletedLevel2Mission(supabase, 'kali');
          setMissionCompleted(done);
        }
      })
      .finally(() => setLoading(false));
  }, [router, supabase]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  const pickupLog = useCallback((log) => {
    if (carriedRef.current || placedRef.current.includes(log.id) || doneRef.current) return;
    if (log.side === 'right' && placedRef.current.length < 2) {
      setToast({
        type: 'info',
        text: '⚠️ Rakit dhisik 2 batang kayu ing kali supaya bisa nyebrang njupuk kayu seberang!',
      });
      return;
    }
    setIntroDismissed(true);
    carriedRef.current = log.id;
    setCarriedLog(log.id);
    setToast({
      type: 'success',
      text: `🪵 ${log.label} dijupuk! Gawa menyang ngarep kali kanggo masang jembatan.`,
    });
  }, []);

  const placeCarriedLog = useCallback(() => {
    const id = carriedRef.current;
    if (!id || placedRef.current.includes(id) || doneRef.current) return;

    carriedRef.current = null;
    setCarriedLog(null);

    const next = [...placedRef.current, id];
    placedRef.current = next;
    setPlacedLogs(next);

    if (next.length === 1) {
      setToast({
        type: 'success',
        text: '🪵 Kayu 1/3 terpasang! Jupuk 1 kayu maneh ing sisih kiwa.',
      });
    } else if (next.length === 2) {
      setToast({
        type: 'success',
        text: '🌉 Kayu 2/3 terpasang! Saiki bisa nyebrang njupuk kayu ing seberang kali!',
      });
    } else {
      doneRef.current = true;
      autoTargetRef.current = null;
      recordLevel2Mission(supabase, 'kali');
      setToast({
        type: 'success',
        text: '🌉 Jembatan kayu dadi 3/3! Nyebrang nganti mentok seberang kali...',
      });
      setIsCrossing(true);
    }
  }, [supabase]);

  // Auto-cross jembatan setelah 3/3 kayu terpasang
  useEffect(() => {
    if (!isCrossing) return;
    let rafId = null;
    let lastTime = performance.now();

    const tick = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const nx = Math.min(98, posRef.current.x + CROSS_SPEED * dt);
      const next = { x: nx, y: bridgePathY(nx) };
      posRef.current = next;
      setFacingLeft(false);
      setIsWalking(true);
      setCharPos(next);

      if (nx >= 97.5) {
        setIsCrossing(false);
        setIsWalking(false);
        router.push('/level2/jurang');
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [isCrossing, router]);

  // Loop jalan bebas 360° (Analog + WASD/Arrows + klik target kayu/sungai)
  useEffect(() => {
    if (loading) return;
    let rafId = null;
    let lastTime = performance.now();

    const loop = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (!doneRef.current) {
        let ix = analogRef.current.active ? analogRef.current.x : 0;
        let iy = analogRef.current.active ? analogRef.current.y : 0;
        const keys = keysRef.current;
        if (keys.has('ArrowLeft') || keys.has('KeyA')) ix -= 1;
        if (keys.has('ArrowRight') || keys.has('KeyD')) ix += 1;
        if (keys.has('ArrowUp') || keys.has('KeyW')) iy -= 1;
        if (keys.has('ArrowDown') || keys.has('KeyS')) iy += 1;

        let dx = 0;
        let dy = 0;
        const mag = Math.hypot(ix, iy);
        if (mag > 0.08) {
          autoTargetRef.current = null;
          setIntroDismissed(true);
          const norm = mag > 1 ? 1 / mag : 1;
          dx = ix * norm * WALK_SPEED_X * dt;
          dy = iy * norm * WALK_SPEED_Y * dt;
        } else if (autoTargetRef.current) {
          const t = autoTargetRef.current;
          const vx = t.x - posRef.current.x;
          const vy = t.y - posRef.current.y;
          const d = Math.hypot(vx, vy);
          if (d <= 2.4) {
            autoTargetRef.current = null;
            if (t.type === 'log') pickupLog(t.log);
            else if (t.type === 'river') placeCarriedLog();
          } else {
            dx = (vx / d) * WALK_SPEED_X * 1.1 * dt;
            dy = (vy / d) * WALK_SPEED_Y * 1.1 * dt;
          }
        }

        if (Math.abs(dx) > 0.01 || Math.abs(dy) > 0.01) {
          if (dx < -0.02) setFacingLeft(true);
          else if (dx > 0.02) setFacingLeft(false);

          setIsWalking(true);
          if (walkStopRef.current) clearTimeout(walkStopRef.current);
          walkStopRef.current = setTimeout(() => setIsWalking(false), 160);

          const cur = posRef.current;
          const maxBridgeX = placedRef.current.length >= 2 ? 82 : 51;
          const nx = Math.max(12, Math.min(maxBridgeX, cur.x + dx));
          const ny = Math.max(30, Math.min(90, cur.y + dy));
          const next = { x: nx, y: ny };
          posRef.current = next;
          setCharPos(next);

          // Proximity auto-pickup kayu
          if (!carriedRef.current) {
            for (const lg of LOGS) {
              if (placedRef.current.includes(lg.id)) continue;
              if (lg.side === 'right' && placedRef.current.length < 2) continue;
              if (Math.hypot(nx - lg.walkX, ny - lg.walkY) < 8.5) {
                pickupLog(lg);
                break;
              }
            }
          } else {
            // Proximity auto-place di depan sungai (sisi kiri atau tepi jembatan kanan)
            const nearLeftBank = Math.hypot(nx - RIVER_DROP.x, ny - RIVER_DROP.y) < 9.5;
            const nearRightBridge =
              placedRef.current.length >= 2 && Math.hypot(nx - 68.0, ny - 55.5) < 9.0;
            if (nearLeftBank || nearRightBridge) {
              placeCarriedLog();
            }
          }
        }
      }

      rafId = requestAnimationFrame(loop);
    };

    const down = (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) {
        e.preventDefault();
        keysRef.current.add(e.code);
      }
    };
    const up = (e) => keysRef.current.delete(e.code);

    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    rafId = requestAnimationFrame(loop);

    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      cancelAnimationFrame(rafId);
      if (walkStopRef.current) clearTimeout(walkStopRef.current);
    };
  }, [loading, pickupLog, placeCarriedLog]);

  if (loading) {
    return (
      <div className="w-screen h-screen bg-[#020705] flex flex-col items-center justify-center text-yellow-400 gap-3 font-sans select-none">
        <div className="w-10 h-10 border-3 border-yellow-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm tracking-wide text-amber-200">Mbukak Kali Gunung Wilis...</p>
      </div>
    );
  }

  return (
    <div className="relative w-screen h-screen bg-[#020705] text-stone-100 flex flex-col items-center justify-center overflow-hidden select-none font-sans">
      <div className="relative w-full h-full max-w-[calc(100vh*16/9)] max-h-[calc(100vw*9/16)] aspect-[16/9] overflow-hidden shadow-2xl select-none">
        {/* Background kali bersih tanpa 3 batang kayu statis */}
        <Image
          src="/assets/level2/screen_kali_kosong.jpg"
          alt="Alas Gunung Wilis - Kali Banter"
          fill
          priority
          sizes="100vw"
          className="object-contain object-center"
        />

        {/* Top Navbar Hitboxes (Unified 16:9 Header) */}
        <Link href="/beranda" title="Rara Kuning - Beranda" className="absolute left-[1.5%] top-[0.5%] w-[28.0%] h-[8.5%] rounded-md bg-transparent hover:bg-yellow-400/10 cursor-pointer z-30" />
        <Link href="/beranda" title="Menu" className="absolute left-[33.0%] top-[1.5%] w-[6.2%] h-[6.5%] rounded-md bg-transparent hover:bg-yellow-400/15 cursor-pointer z-30" />
        <Link href="/cptp" title="CP/TP" className="absolute left-[42.8%] top-[1.5%] w-[7.0%] h-[6.5%] rounded-md bg-transparent hover:bg-yellow-400/15 cursor-pointer z-30" />
        <Link href="/profile" title="Profil Murid" className="absolute left-[53.2%] top-[1.5%] w-[11.2%] h-[6.5%] rounded-md bg-transparent hover:bg-yellow-400/15 cursor-pointer z-30" />
        <Link href="/pengembang" title="Profil Pengembang" className="absolute left-[67.8%] top-[1.5%] w-[16.8%] h-[6.5%] rounded-md bg-transparent hover:bg-yellow-400/15 cursor-pointer z-30" />

        {/* Status Badge Susunan Kayu */}
        <div className="absolute top-[20%] right-4 z-[35] flex items-center gap-2 px-4 py-1.5 rounded-full bg-stone-950/90 border border-yellow-400/80 shadow-2xl">
          <span className="text-yellow-400 font-bold text-xs sm:text-sm">🪵 Jembatan Kayu:</span>
          <div className="flex items-center gap-1.5">
            {[1, 2, 3].map((step) => (
              <span
                key={step}
                className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black ${
                  placedLogs.length >= step
                    ? 'bg-yellow-400 text-stone-950 scale-110'
                    : 'bg-stone-800 text-stone-400 border border-stone-600'
                }`}
              >
                {placedLogs.length >= step ? '✓' : step}
              </span>
            ))}
          </div>
        </div>

        {/* River Crossing Drop Zone (bisa diklik saat membawa kayu supaya karakter langsung menghampiri & memasang) */}
        <button
          type="button"
          onClick={() => {
            if (!carriedLog) return;
            setIntroDismissed(true);
            autoTargetRef.current = {
              type: 'river',
              x: placedLogs.length >= 2 && posRef.current.x > 60 ? 68.0 : RIVER_DROP.x,
              y: RIVER_DROP.y,
            };
          }}
          title="Pasang kayu ing kali"
          className={`absolute left-[46.0%] top-[44.0%] w-[26.0%] h-[24.0%] rounded-3xl z-20 cursor-pointer transition-all flex items-center justify-center ${
            carriedLog
              ? 'ring-2 ring-yellow-300/90 bg-cyan-400/20 animate-pulse'
              : 'bg-transparent pointer-events-none'
          }`}
        >
          {carriedLog && (
            <span className="px-3 py-1 rounded-full bg-stone-950/90 border border-yellow-400 text-yellow-200 text-[10px] sm:text-xs font-bold shadow-xl">
              🌊 Tempel kayu ({placedLogs.length + 1}/3)
            </span>
          )}
        </button>

        {/* Jembatan 1..3 Kayu yang sudah terpasang */}
        {placedLogs.length > 0 && (
          <div className="absolute left-[48.0%] top-[44.5%] w-[26.5%] h-[22.0%] z-[24] pointer-events-none">
            {placedLogs.length >= 1 && (
              <div
                className="absolute left-[0%] top-[0%] w-[94%] h-[58%]"
                style={{ transform: 'rotate(-8deg)', filter: 'drop-shadow(0 8px 12px rgba(0,0,0,0.85))' }}
              >
                <Image src="/assets/level2/item-kayu-jembatan.png" alt="Kayu 1" fill priority sizes="260px" className="object-contain" />
              </div>
            )}
            {placedLogs.length >= 2 && (
              <div
                className="absolute left-[2%] top-[22%] w-[96%] h-[60%]"
                style={{ transform: 'rotate(-7deg)', filter: 'drop-shadow(0 10px 14px rgba(0,0,0,0.85))' }}
              >
                <Image src="/assets/level2/item-kayu-jembatan.png" alt="Kayu 2" fill priority sizes="260px" className="object-contain" />
              </div>
            )}
            {placedLogs.length >= 3 && (
              <div
                className="absolute left-[4%] top-[44%] w-[98%] h-[62%]"
                style={{ transform: 'rotate(-6deg)', filter: 'drop-shadow(0 12px 18px rgba(0,0,0,0.9))' }}
              >
                <Image src="/assets/level2/item-kayu-jembatan.png" alt="Kayu 3" fill priority sizes="280px" className="object-contain" />
              </div>
            )}
          </div>
        )}

        {/* 3 Batang Kayu Dinamis (LANGSUNG HILANG dari tanah saat diambil atau terpasang!) */}
        {LOGS.map((lg) => {
          const isGone = carriedLog === lg.id || placedLogs.includes(lg.id);
          if (isGone) return null;
          const isLockedRight = lg.side === 'right' && placedLogs.length < 2;

          return (
            <button
              key={lg.id}
              type="button"
              onClick={() => {
                setIntroDismissed(true);
                if (isLockedRight) {
                  setToast({
                    type: 'info',
                    text: '⚠️ Rakit dhisik 2 batang kayu ing kali supaya bisa nyebrang njupuk kayu seberang!',
                  });
                  return;
                }
                if (carriedLog) {
                  setToast({
                    type: 'info',
                    text: '🌊 Gawa kayu sing lagi kokcekeli menyang ngarep kali dhisik!',
                  });
                  return;
                }
                autoTargetRef.current = { type: 'log', log: lg, x: lg.walkX, y: lg.walkY };
              }}
              style={{
                left: lg.left,
                top: lg.top,
                width: lg.width,
                height: lg.height,
                transform: `rotate(${lg.rotate}deg)`,
              }}
              title={isLockedRight ? 'Rakit 2 kayu dhisik kanggo nyebrang' : `Hampiri & jupuk ${lg.label}`}
              className={`absolute z-25 cursor-pointer transition-transform ${
                isLockedRight ? 'opacity-85 hover:scale-105' : 'hover:scale-105 animate-pulse'
              }`}
            >
              <Image
                src="/assets/level2/item-kayu-jembatan.png"
                alt={lg.label}
                fill
                sizes="220px"
                className="object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.85)]"
              />
              {isLockedRight && (
                <span className="absolute -top-2 right-1 px-2 py-0.5 rounded-full bg-stone-950/90 border border-amber-400 text-amber-200 text-[9px] font-bold">
                  🔒 2/3
                </span>
              )}
            </button>
          );
        })}

        {/* BUBBLE PACELATHON AWAL SCENE */}
        <IntroSpeechBubbles
          visible={!introDismissed && !isCrossing && placedLogs.length === 0 && !carriedLog}
          onDismiss={() => setIntroDismissed(true)}
          left="1.5%"
          bottom="64%"
          width="31.5%"
          leftBubble={{
            speaker: 'Putri Rara Runting',
            text: 'Waahh... kali iki banyune banter tenan. Kepriye iki carane nyebrang?',
          }}
          rightBubble={{
            speaker: 'Putri Rara Kuning',
            text: 'Aja grusa-grusu, iki ana kayu gelondongan, ayo dijupuk lan disusun supaya bisa nyebrang!',
          }}
        />

        {/* SPRITE 2D PIXEL ART (Kayu menempel di tangan Rara Kuning saat dibawa!) */}
        <div
          className="absolute z-30 pointer-events-none"
          style={{
            left: `${charPos.x}%`,
            top: `${charPos.y}%`,
            transform: 'translate(-50%, -100%)',
          }}
        >
          <PixelRoroPair
            isWalking={isWalking}
            facingLeft={facingLeft}
            heightCss="clamp(64px, 18vh, 126px)"
            kuningHandItem={
              carriedLog ? (
                <Image
                  src="/assets/level2/item-kayu-jembatan.png"
                  alt="Kayu Jembatan"
                  fill
                  sizes="160px"
                  className="object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.85)]"
                />
              ) : null
            }
            kuningHandItemStyle={{
              left: '62%',
              top: '56%',
              width: '138%',
              aspectRatio: '640 / 309',
              transform: 'translate(-20%, -50%) rotate(-10deg)',
              zIndex: 5,
            }}
          />
        </div>

        {/* Analog Kontroler 360° */}
        <AnalogJoystick
          onChange={(v) => {
            analogRef.current = v;
          }}
        />

        <div className="absolute top-[20%] left-4 z-[35] flex items-center gap-2">
          <Link
            href="/level2/alas"
            className="px-3 py-1.5 rounded-full bg-stone-950/85 border border-yellow-500/50 text-yellow-300 text-[10px] sm:text-xs font-bold"
          >
            ⬅ Tebang Wit
          </Link>
        </div>
      </div>

      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 max-w-md w-[90%] px-4 py-2 rounded-2xl border bg-stone-900/95 border-yellow-400 text-yellow-300 text-xs sm:text-sm font-bold shadow-2xl">
          {toast.text}
        </div>
      )}
      <MissionCompletedBanner
        isCompleted={missionCompleted}
        isReplaying={isReplaying}
        onReplay={() => setIsReplaying(true)}
        nextHref="/level2/jurang"
        nextLabel="Jurang Tali"
      />
    </div>
  );
}
