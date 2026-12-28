'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import AnalogJoystick from '@/components/game/AnalogJoystick';
import { recordLevel2Mission, hasCompletedLevel2Mission } from '@/lib/level2Progress';
import MissionCompletedBanner from '@/components/game/MissionCompletedBanner';

const NGOLAH_STEPS = [
  {
    step: 1,
    title: 'Nresiki Godhong',
    short: 'Resiki godhong-godhongé',
    actionLabel: '🕹️ Kumbah nganggo Analog',
    desc: 'Puter Analog (utawa tutul tampah) kanggo ngresiki gegodhongan jamu nganti 100%!',
    image: '/assets/level2/screen_ngolah_step1.jpg',
    rowTop: '30.5%',
    rowHeight: '14.5%',
  },
  {
    step: 2,
    title: 'Iris Cilik-cilik',
    short: 'Iris cilik-cilik',
    actionLabel: '🔪 Iris nganggo Analog / Klik',
    desc: 'Puter Analog (utawa tutul talenan) kanggo ngiris gegodhongan dadi cilik-cilik nganti 100%!',
    image: '/assets/level2/screen_ngolah_step2.jpg',
    rowTop: '45.5%',
    rowHeight: '13.5%',
  },
  {
    step: 3,
    title: 'Ulek Nganti Halus',
    short: 'Ulek nganti halus',
    actionLabel: '🕹️ Ulek nganggo Analog',
    desc: 'Puter Analog (utawa tutul lumpang) kanggo ngulek gegodhongan nganti alus 100%!',
    image: '/assets/level2/screen_ngolah_step3.jpg',
    rowTop: '59.0%',
    rowHeight: '13.5%',
  },
  {
    step: 4,
    title: 'Godhog Karo Banyu',
    short: 'Godhog karo banyu nganti mateng',
    actionLabel: '🔥 Godhog & Aduk Jamu',
    desc: 'Tutul kendhil kanggo ngudheg lan nggodhog jamu ing ndhuwur geni nganti umob 100%!',
    image: '/assets/level2/screen_ngolah_step4.jpg',
    rowTop: '73.0%',
    rowHeight: '16.5%',
  },
];

const BASKET_ITEMS = [
  {
    id: 'tapak_liman',
    name: 'Godhong Tapak Liman',
    leftIntro: '8.0%',
    leftStep: '37.8%',
    info: '🍃 Godhong Tapak Liman: Ngudhunake benter lan mbiyantu ngempiske abuh gondhok.',
  },
  {
    id: 'sirih',
    name: 'Godhong Sirih',
    leftIntro: '21.0%',
    leftStep: '52.2%',
    info: '🍃 Godhong Sirih: Ngresiki kuman kulit lan ngurangi gatel-gatel.',
  },
  {
    id: 'sambiloto',
    name: 'Godhong Sambiloto',
    leftIntro: '33.6%',
    leftStep: '66.4%',
    info: '🍃 Godhong Sambiloto: Jamu pait kang mandi kanggo marasake lelara kuning.',
  },
  {
    id: 'mindi',
    name: 'Godhong Mindi',
    leftIntro: '46.2%',
    leftStep: '80.8%',
    info: '🍃 Godhong Mindi: Nguwatake daya tahan awak lan marasake lelara kulit.',
  },
];

export default function Level2NgolahJamuPage() {
  const router = useRouter();
  const supabase = createClient();

  const audioCtxRef = useRef(null);
  const lastSoundRef = useRef(0);
  const analogRef = useRef({ x: 0, y: 0, active: false });
  const prevInputRef = useRef({ x: 0, y: 0 });
  const cuciAccumRef = useRef(0);
  const prevCuciFrameRef = useRef(0);
  const cuciProgressRef = useRef(0);
  const irisAccumRef = useRef(0);
  const prevIrisFrameRef = useRef(0);
  const irisProgressRef = useRef(0);
  const ulekAccumRef = useRef(0);
  const prevFrameRef = useRef(0);
  const ulekProgressRef = useRef(0);
  const completedRef = useRef(false);

  const [loading, setLoading] = useState(true);
  const [audioPlaying, setAudioPlaying] = useState(false);

  // 0 = Intro (Resi Darmo), 1..4 = Step aktif
  const [currentStep, setCurrentStep] = useState(0);
  const [cuciFrame, setCuciFrame] = useState(0); // 0..4 dikontrol langsung saka Analog
  const [irisFrame, setIrisFrame] = useState(0); // 0..4 dikontrol Analog / klik talenan
  const [resiFrame, setResiFrame] = useState(0); // 0..5 dikontrol langsung saka Analog
  const [completedSteps, setCompletedSteps] = useState([]); // [1, 2, 3, 4]
  const [progress, setProgress] = useState({ 1: 0, 2: 0, 3: 0, 4: 0 });
  const [actionBurst, setActionBurst] = useState(false);
  const [particles, setParticles] = useState([]);
  const [toast, setToast] = useState(null);

  const [missionCompleted, setMissionCompleted] = useState(false);
  const [isReplaying, setIsReplaying] = useState(false);

  useEffect(() => {
    router.prefetch('/level2/ngunjuk');
    supabase.auth
      .getUser()
      .then(async ({ data: { user } }) => {
        if (!user) router.push('/login?role=murid');
        else {
          const done = await hasCompletedLevel2Mission(supabase, 'ngolah');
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

  const playFxSound = useCallback((type = 'step') => {
    if (typeof window === 'undefined') return;
    const nowMs = performance.now();
    if (nowMs - lastSoundRef.current < 120) return;
    lastSoundRef.current = nowMs;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!audioCtxRef.current && AudioCtx) audioCtxRef.current = new AudioCtx();
      const ctx = audioCtxRef.current;
      if (!ctx) return;
      if (ctx.state === 'suspended') ctx.resume();

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      if (type === 'wash') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(860, now + 0.08);
        gain.gain.setValueAtTime(0.14, now);
        gain.gain.exponentialRampToValueAtTime(0.005, now + 0.11);
      } else if (type === 'chop') {
        osc.type = 'square';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(80, now + 0.06);
        gain.gain.setValueAtTime(0.11, now);
        gain.gain.exponentialRampToValueAtTime(0.005, now + 0.075);
      } else if (type === 'grind') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(145, now);
        osc.frequency.exponentialRampToValueAtTime(64, now + 0.085);
        gain.gain.setValueAtTime(0.16, now);
        gain.gain.exponentialRampToValueAtTime(0.005, now + 0.095);
      } else if (type === 'boil') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(340, now);
        osc.frequency.exponentialRampToValueAtTime(580, now + 0.1);
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.exponentialRampToValueAtTime(0.005, now + 0.12);
      } else {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(523.25, now);
        osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.18);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.005, now + 0.25);
      }
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.28);
    } catch {
      // Ignore audio restriction
    }
  }, []);

  const spawnParticles = useCallback((emoji, cx = 66, cy = 72) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const burst = Array.from({ length: 4 }).map((_, i) => ({
      id: `${id}-${i}`,
      emoji,
      left: cx + (Math.random() - 0.5) * 18,
      top: cy + (Math.random() - 0.5) * 10,
      dx: (Math.random() - 0.5) * 70,
      dy: -(Math.random() * 45 + 20),
    }));
    setParticles((prev) => [...prev.slice(-12), ...burst]);
    setTimeout(() => {
      setParticles((prev) => prev.filter((p) => !p.id.startsWith(id)));
    }, 700);
  }, []);

  const completeCurrentStep = useCallback(
    (stepNum) => {
      setCompletedSteps((prev) => (prev.includes(stepNum) ? prev : [...prev, stepNum]));
      playFxSound('step');

      if (stepNum < 4) {
        setToast({
          type: 'success',
          text: `✓ Tahap ${stepNum} rampung! Lanjut menyang Tahap ${stepNum + 1}: ${NGOLAH_STEPS[stepNum].title}!`,
        });
      } else if (!completedRef.current) {
        completedRef.current = true;
        setToast({
          type: 'success',
          text: '🍵 Jamu wis mateng 100%! Lanjut menyang adegan ngunjuk jamu...',
        });
        recordLevel2Mission(supabase, 'ngolah');
        setTimeout(() => router.push('/level2/ngunjuk'), 1100);
      }
    },
    [playFxSound, router, supabase]
  );

  const performStepAction = useCallback(
    (stepNum, amount = 25) => {
      setActionBurst(true);
      setTimeout(() => setActionBurst(false), 180);

      const fxMap = { 1: ['wash', '💧'], 2: ['chop', '🍃'], 3: ['grind', '🌿'], 4: ['boil', '💨'] };
      const [sound, emoji] = fxMap[stepNum] || ['step', '✨'];
      playFxSound(sound);
      spawnParticles(emoji, stepNum === 4 ? 66 : 64, stepNum === 4 ? 62 : 70);

      setProgress((prev) => {
        const cur = prev[stepNum] || 0;
        if (cur >= 100) return prev;
        const nextVal = Math.min(100, cur + amount);
        if (stepNum === 1) cuciProgressRef.current = nextVal;
        if (stepNum === 2) irisProgressRef.current = nextVal;
        if (stepNum === 3) ulekProgressRef.current = nextVal;
        if (nextVal >= 100) {
          setTimeout(() => completeCurrentStep(stepNum), 80);
        }
        return { ...prev, [stepNum]: nextVal };
      });
    },
    [completeCurrentStep, playFxSound, spawnParticles]
  );

  // Kontrol Analog 360° & WASD/Arrows kanggo Step 1 (Nyuci), Step 2 (Iris), & Step 3 (Ngulek)
  useEffect(() => {
    if (loading || (currentStep !== 1 && currentStep !== 2 && currentStep !== 3)) return;
    const activeKeys = new Set();
    const keyVec = {
      ArrowUp: [0, -1],
      KeyW: [0, -1],
      ArrowDown: [0, 1],
      KeyS: [0, 1],
      ArrowLeft: [-1, 0],
      KeyA: [-1, 0],
      ArrowRight: [1, 0],
      KeyD: [1, 0],
    };

    let rafId = null;
    let lastTime = performance.now();

    const loop = (now) => {
      const dtSec = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      let ax = analogRef.current.active ? analogRef.current.x : 0;
      let ay = analogRef.current.active ? analogRef.current.y : 0;
      if (!analogRef.current.active && activeKeys.size > 0) {
        activeKeys.forEach((code) => {
          const v = keyVec[code];
          if (v) {
            ax += v[0];
            ay += v[1];
          }
        });
      }

      const mag = Math.min(1, Math.hypot(ax, ay));
      const deltaMove = Math.hypot(ax - prevInputRef.current.x, ay - prevInputRef.current.y);
      prevInputRef.current = { x: ax, y: ay };

      const moving = analogRef.current.active || activeKeys.size > 0;
      if (moving && (mag > 0.14 || deltaMove > 0.02)) {
        const frameInc = Math.min(0.55, deltaMove * 1.15 + (mag > 0.16 ? mag * 5.2 * dtSec : 0));
        const inc = Math.min(4.0, (deltaMove * 10 + mag * 14 * dtSec) * 1.6);

        if (currentStep === 1) {
          cuciAccumRef.current += frameInc;
          const nextFrame = Math.floor(cuciAccumRef.current) % 5;
          if (nextFrame !== prevCuciFrameRef.current) {
            prevCuciFrameRef.current = nextFrame;
            setCuciFrame(nextFrame);
          }
          if (cuciProgressRef.current < 100) {
            performStepAction(1, inc);
          }
        } else if (currentStep === 2) {
          irisAccumRef.current += frameInc * 1.1;
          const nextFrame = Math.floor(irisAccumRef.current) % 5;
          if (nextFrame !== prevIrisFrameRef.current) {
            prevIrisFrameRef.current = nextFrame;
            setIrisFrame(nextFrame);
          }
          if (irisProgressRef.current < 100) {
            performStepAction(2, inc);
          }
        } else {
          ulekAccumRef.current += frameInc;
          const nextFrame = Math.floor(ulekAccumRef.current) % 6;
          if (nextFrame !== prevFrameRef.current) {
            prevFrameRef.current = nextFrame;
            setResiFrame(nextFrame);
          }
          if (ulekProgressRef.current < 100) {
            performStepAction(3, inc);
          }
        }
      }
      rafId = requestAnimationFrame(loop);
    };

    const down = (e) => {
      if (keyVec[e.code]) {
        e.preventDefault();
        activeKeys.add(e.code);
      }
    };
    const up = (e) => activeKeys.delete(e.code);

    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    rafId = requestAnimationFrame(loop);

    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [currentStep, loading, performStepAction]);

  const handleSelectStep = (stepNum) => {
    const prevDone = stepNum === 1 || completedSteps.includes(stepNum - 1);
    if (!prevDone && !completedSteps.includes(stepNum)) {
      const needed = stepNum - 1;
      setToast({
        type: 'info',
        text: `⚠️ Rampungke Tahap ${needed} (${NGOLAH_STEPS[needed - 1].title}) dhisik ya!`,
      });
      return;
    }
    setCurrentStep(stepNum);
  };

  if (loading) {
    return (
      <div className="w-screen h-screen bg-[#120b05] flex flex-col items-center justify-center text-yellow-400 gap-3 font-sans select-none">
        <div className="w-10 h-10 border-4 border-yellow-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm tracking-wide text-amber-200">Nyiapake Piranti Ngolah Jamu Resi Darmo...</p>
      </div>
    );
  }

  const activeObj = currentStep > 0 ? NGOLAH_STEPS[currentStep - 1] : null;
  const activeProg = currentStep > 0 ? Math.floor(progress[currentStep] || 0) : 0;
  const isStepDone = currentStep > 0 && completedSteps.includes(currentStep);

  return (
    <div className="relative w-screen h-screen bg-[#120b05] text-stone-100 flex items-center justify-center overflow-hidden select-none font-sans">
      <style>{`
        @keyframes ngolahParticle {
          0%   { opacity: 1; transform: translate(0, 0) scale(1); }
          100% { opacity: 0; transform: translate(var(--dx), var(--dy)) scale(0.5); }
        }
        @keyframes steamRise {
          0%   { opacity: 0.0; transform: translateY(8px) scale(0.8); }
          40%  { opacity: 0.7; }
          100% { opacity: 0; transform: translateY(-48px) scale(1.45); }
        }
      `}</style>

      {/* Preload Spritesheet Cuci, Iris Pisau & Resi Darmo Ngulek */}
      <div className="hidden" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/assets/level2/cuci-godhong-sheet.png" alt="" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/assets/level2/iris-pisau-sheet.png" alt="" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/assets/level2/resi-ngolah-sheet.png" alt="" />
      </div>

      {/* Container 16:9 (1280 x 720) */}
      <div className="relative w-full h-full max-w-[calc(100vh*16/9)] max-h-[calc(100vw*9/16)] aspect-[16/9] overflow-hidden shadow-2xl select-none">
        {currentStep === 3 ? (
          <>
            <Image
              src="/assets/level2/screen_ngolah_clean.jpg"
              alt="Lv 2 – Resi Darmo Ngulek Jamu"
              fill
              priority
              sizes="100vw"
              className="object-contain object-center z-0"
            />
            {/* Sprite Animasi 6-Frame Resi Darmo Ngulek Jamu (Dikontrol Analog) */}
            <div
              aria-label="Resi Darmo Ngulek Gegodhongan Jamu"
              className="absolute pointer-events-none z-10"
              style={{
                left: '32.3%',
                top: '22.6%',
                width: '27.0%',
                height: '61.3%',
                backgroundImage: "url('/assets/level2/resi-ngolah-sheet.png')",
                backgroundSize: '600% 100%',
                backgroundPosition: `${(resiFrame / 5) * 100}% 0%`,
                backgroundRepeat: 'no-repeat',
              }}
            />
            <Image
              src="/assets/level2/screen_ngolah_fg.png"
              alt=""
              fill
              priority
              sizes="100vw"
              className="object-contain object-center pointer-events-none z-[15]"
            />
          </>
        ) : (
          <Image
            src={currentStep === 0 ? '/assets/level2/screen_ngolah_intro.jpg' : activeObj.image}
            alt={currentStep === 0 ? 'Lv 2 – Ngolah Jamu Intro' : `Lv 2 – ${activeObj.title}`}
            fill
            priority
            sizes="100vw"
            className={`object-contain object-center transition-transform duration-150 ${
              actionBurst ? 'scale-[1.008]' : 'scale-100'
            }`}
          />
        )}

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

        {/* ========================================================
            INTRO SCREEN (STEP 0)
           ======================================================== */}
        {currentStep === 0 && (
          <>
            {BASKET_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setToast({ type: 'info', text: item.info })}
                style={{ left: item.leftIntro }}
                title={item.name}
                className="absolute top-[74.5%] w-[12.0%] h-[22.0%] rounded-2xl bg-transparent hover:bg-yellow-400/10 hover:ring-2 hover:ring-yellow-300/60 cursor-pointer z-25"
              >
                <span className="sr-only">{item.name}</span>
              </button>
            ))}

            {/* Tombol Bacut -> mlebu Tahap 1 */}
            <button
              type="button"
              onClick={() => {
                playFxSound('step');
                setCurrentStep(1);
                setToast({ type: 'info', text: NGOLAH_STEPS[0].desc });
              }}
              title="Miwiti Tahap 1: Nresiki Godhong"
              className="absolute left-[74.0%] top-[87.2%] w-[23.6%] h-[9.2%] rounded-full bg-transparent hover:bg-yellow-300/15 hover:ring-4 hover:ring-yellow-300 cursor-pointer z-30 transition-all"
            >
              <span className="sr-only">Bacut</span>
            </button>
          </>
        )}

        {/* ========================================================
            STEP 1..4 INTERACTIVE SCREENS
           ======================================================== */}
        {currentStep > 0 && (
          <>
            {/* Left Panel: Klikable 4 Tahap Ngolah Jamu */}
            {NGOLAH_STEPS.map((st) => {
              const done = completedSteps.includes(st.step);
              const active = currentStep === st.step;
              return (
                <button
                  key={st.step}
                  type="button"
                  onClick={() => handleSelectStep(st.step)}
                  style={{ top: st.rowTop, height: st.rowHeight }}
                  title={`Tahap ${st.step}: ${st.title}`}
                  className={`absolute left-[4.2%] w-[27.8%] rounded-xl z-30 cursor-pointer flex items-start justify-end p-1.5 transition-all ${
                    active
                      ? 'ring-2 ring-yellow-300 bg-yellow-300/5'
                      : done
                      ? 'bg-emerald-500/10 ring-1 ring-emerald-400/70'
                      : 'hover:bg-amber-400/10'
                  }`}
                >
                  {done && (
                    <span className="px-1.5 py-0.5 rounded-full bg-emerald-800 border border-emerald-300 text-emerald-100 text-[10px] font-black shadow">
                      ✓
                    </span>
                  )}
                  <span className="sr-only">{st.title}</span>
                </button>
              );
            })}

            {/* Top Shelf: 4 Herb Baskets Info */}
            {BASKET_ITEMS.map((item) => (
              <button
                key={`step-b-${item.id}`}
                type="button"
                onClick={() => setToast({ type: 'info', text: item.info })}
                style={{ left: item.leftStep }}
                title={item.name}
                className="absolute top-[33.0%] w-[13.0%] h-[22.5%] rounded-2xl bg-transparent hover:bg-yellow-300/10 cursor-pointer z-25"
              >
                <span className="sr-only">{item.name}</span>
              </button>
            ))}

            {/* Animated Steam & Fire Glow for Step 4 (Godhog Karo Banyu) */}
            {currentStep === 4 && (
              <div className="absolute left-[54%] top-[54%] w-[22%] h-[32%] pointer-events-none z-20 flex items-center justify-center">
                <div className="w-24 h-24 rounded-full bg-orange-500/20 blur-xl animate-pulse translate-y-12" />
                {[0, 1, 2].map((idx) => (
                  <span
                    key={idx}
                    style={{
                      left: `${34 + idx * 14}%`,
                      animation: `steamRise 2.1s ease-out ${idx * 0.65}s infinite`,
                    }}
                    className="absolute top-[6%] text-2xl sm:text-3xl opacity-65"
                  >
                    💨
                  </span>
                ))}
              </div>
            )}

            {/* Hitbox Tombol Bacut bawaan pada gambar Step 4 */}
            {currentStep === 4 && (
              <button
                type="button"
                onClick={() => {
                  recordLevel2Mission(supabase, 'ngolah');
                  router.push('/level2/ngunjuk');
                }}
                title="Bacut menyang Nglunjuk Jamu"
                className={`absolute left-[78.2%] top-[83.2%] w-[17.5%] h-[9.0%] rounded-full z-35 cursor-pointer transition-all ${
                  isStepDone
                    ? 'bg-yellow-300/20 ring-4 ring-yellow-300 animate-pulse'
                    : 'bg-transparent hover:bg-yellow-300/15'
                }`}
              >
                <span className="sr-only">Bacut</span>
              </button>
            )}

            {/* Sprite Animasi 5-Frame Tangan Nyuci Godhong (Tahap 1) */}
            {currentStep === 1 && (
              <div
                aria-label="Nresiki Godhong Jamu"
                className="absolute pointer-events-none z-20"
                style={{
                  left: '51.5%',
                  top: '57.5%',
                  width: '28.5%',
                  height: '30.5%',
                  backgroundImage: "url('/assets/level2/cuci-godhong-sheet.png')",
                  backgroundSize: '500% 100%',
                  backgroundPosition: `${(cuciFrame / 4) * 100}% 0%`,
                  backgroundRepeat: 'no-repeat',
                  filter: 'drop-shadow(0 6px 12px rgba(0,0,0,0.45))',
                }}
              />
            )}

            {/* Sprite Animasi 5-Frame Pisau Ngiris Godhong (Tahap 2) */}
            {currentStep === 2 && (
              <div
                aria-label="Pisau Ngiris Godhong Jamu"
                className="absolute pointer-events-none z-20 transition-all duration-150"
                style={{
                  left: `${49 + (irisFrame % 4) * 5.2}%`,
                  top: '72.0%',
                  width: '24.5%',
                  height: '13.8%',
                  backgroundImage: "url('/assets/level2/iris-pisau-sheet.png')",
                  backgroundSize: '500% 100%',
                  backgroundPosition: `${(irisFrame / 4) * 100}% 0%`,
                  backgroundRepeat: 'no-repeat',
                  filter: 'drop-shadow(0 6px 10px rgba(0,0,0,0.4))',
                }}
              />
            )}

            {/* Main Interactive Action Area (Basin / Board / Mortar / Kendhil) */}
            <button
              type="button"
              onClick={() => {
                if (!isStepDone) {
                  if (currentStep === 1) {
                    cuciAccumRef.current += 1;
                    setCuciFrame(Math.floor(cuciAccumRef.current) % 5);
                  }
                  if (currentStep === 2) {
                    irisAccumRef.current += 1;
                    setIrisFrame(Math.floor(irisAccumRef.current) % 5);
                  }
                  if (currentStep === 3) {
                    ulekAccumRef.current += 1;
                    setResiFrame(Math.floor(ulekAccumRef.current) % 6);
                  }
                  performStepAction(currentStep, currentStep === 3 ? 20 : 25);
                }
              }}
              title={activeObj.actionLabel}
              className={`absolute left-[36.5%] top-[56.5%] w-[57.5%] h-[34.0%] rounded-2xl z-25 cursor-pointer transition-all ${
                !isStepDone
                  ? 'hover:bg-yellow-300/10 hover:ring-2 hover:ring-yellow-300/60 active:scale-[0.99]'
                  : 'bg-transparent'
              }`}
            >
              <span className="sr-only">{activeObj.actionLabel}</span>
            </button>

            {/* Floating Action Particles */}
            {particles.map((pt) => (
              <span
                key={pt.id}
                style={{
                  left: `${pt.left}%`,
                  top: `${pt.top}%`,
                  '--dx': `${pt.dx}px`,
                  '--dy': `${pt.dy}px`,
                  animation: 'ngolahParticle 0.68s ease-out forwards',
                }}
                className="absolute z-40 pointer-events-none text-lg sm:text-2xl"
              >
                {pt.emoji}
              </span>
            ))}

            {/* Live Progress Bar Overlay */}
            <div className="absolute left-[65.5%] top-[29.2%] -translate-x-1/2 z-30 pointer-events-none min-w-[200px] sm:min-w-[260px] px-3 py-1 rounded-full bg-stone-950/90 border border-yellow-400/80 shadow-xl flex items-center gap-2">
              <span className="text-[9px] sm:text-[11px] font-bold text-amber-200 whitespace-nowrap">
                {activeObj.actionLabel}
              </span>
              <div className="flex-1 h-2 bg-stone-800 rounded-full overflow-hidden border border-stone-700">
                <div
                  className="h-full bg-gradient-to-r from-amber-500 via-lime-400 to-emerald-400 transition-all duration-150"
                  style={{ width: `${activeProg}%` }}
                />
              </div>
              <span className="text-[10px] sm:text-xs font-black text-yellow-300 w-8 text-right">
                {activeProg}%
              </span>
            </div>

            {/* Analog Joystick KHUSUS Tahap 1 (Nyuci), Tahap 2 (Iris), & Tahap 3 (Ngulek) */}
            {(currentStep === 1 || currentStep === 2 || currentStep === 3) && !isStepDone && (
              <AnalogJoystick
                className={`absolute ${
                  currentStep === 3 ? 'left-[59.9%] bottom-[2.6%]' : 'left-[36.8%] bottom-[4.5%]'
                } w-[10.4%] h-[18.2%] min-w-[70px] min-h-[70px] z-[35] ring-2 ring-yellow-400/80 shadow-[0_0_20px_rgba(250,204,21,0.55)]`}
                onChange={(v) => {
                  analogRef.current = v;
                }}
              />
            )}

            {/* Action Buttons (Bottom Right) */}
            {currentStep !== 4 ? (
              <div className="absolute right-[2.8%] bottom-[3.6%] z-[35] flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCurrentStep(currentStep === 1 ? 0 : currentStep - 1)}
                  className="px-3 py-1.5 rounded-full bg-stone-950/85 hover:bg-stone-900 border border-yellow-500/60 text-yellow-300 text-[10px] sm:text-xs font-bold shadow-md cursor-pointer"
                >
                  ⬅ Bali
                </button>

                {isStepDone ? (
                  <button
                    type="button"
                    onClick={() => {
                      setCurrentStep(currentStep + 1);
                      setToast({ type: 'info', text: NGOLAH_STEPS[currentStep].desc });
                    }}
                    className="px-4 py-1.5 rounded-full bg-gradient-to-r from-emerald-500 to-lime-500 hover:from-emerald-400 hover:to-lime-400 text-stone-950 font-black text-[10px] sm:text-xs shadow-lg cursor-pointer animate-pulse"
                  >
                    {`▶ Lanjut Tahap ${currentStep + 1}`}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => performStepAction(currentStep, currentStep === 3 ? 20 : 25)}
                    className="px-4 py-1.5 rounded-full bg-gradient-to-r from-yellow-500 to-amber-500 hover:from-yellow-400 hover:to-amber-400 text-stone-950 font-black text-[10px] sm:text-xs shadow-lg active:scale-95 transition-all cursor-pointer"
                  >
                    {activeObj.actionLabel} ({activeProg}%)
                  </button>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setCurrentStep(3)}
                className="absolute left-[36.5%] bottom-[4.0%] z-[35] px-3 py-1.5 rounded-full bg-stone-950/85 hover:bg-stone-900 border border-yellow-500/60 text-yellow-300 text-[10px] sm:text-xs font-bold shadow-md cursor-pointer"
              >
                ⬅ Bali
              </button>
            )}
          </>
        )}
      </div>

      {/* Toast Feedback */}
      {toast && (
        <div
          className={`fixed top-4 left-1/2 -translate-x-1/2 z-50 max-w-lg w-[92%] px-4 py-2.5 rounded-2xl border shadow-2xl backdrop-blur-md text-xs sm:text-sm font-bold ${
            toast.type === 'success'
              ? 'bg-emerald-950/95 border-emerald-400 text-emerald-100'
              : 'bg-stone-950/95 border-amber-400/80 text-amber-100'
          }`}
        >
          {toast.text}
        </div>
      )}

      <MissionCompletedBanner
        isCompleted={missionCompleted}
        isReplaying={isReplaying}
        onReplay={() => setIsReplaying(true)}
        nextHref="/level2/ngunjuk"
        nextLabel="Nglunjuk Jamu"
      />
    </div>
  );
}
