'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

export const ALL_GAME_SCENES = [
  { href: '/level1', label: 'Lv 1: Tokoh' },
  { href: '/level2', label: 'Lv 2: Adegan 2' },
  { href: '/level2/orientasi', label: 'Lv 2: Orientasi' },
  { href: '/level2/orientasi/hasil', label: 'Lv 2: Hasil' },
  { href: '/level2/nanjak', label: 'Lv 2: Nanjak' },
  { href: '/level2/mucuk', label: 'Lv 2: Mucuk' },
  { href: '/level2/alas', label: 'Lv 2: Alas' },
  { href: '/level2/kali', label: 'Lv 2: Kali' },
  { href: '/level2/jurang', label: 'Lv 2: Jurang' },
  { href: '/level2/gua', label: 'Lv 2: Gua' },
  { href: '/level2/macan', label: 'Lv 2: Macan' },
  { href: '/level2/pring', label: 'Lv 2: Pring' },
  { href: '/level2/kembang', label: 'Lv 2: Kembang' },
  { href: '/level2/labirin', label: 'Lv 2: Labirin' },
  { href: '/level2/gladhen', label: 'Lv 2: Gladhen' },
  { href: '/level2/padhepokan', label: 'Lv 2: Padhepokan' },
  { href: '/level2/sowan', label: 'Lv 2: Sowan' },
  { href: '/level2/mudhun', label: 'Lv 2: Mudhun' },
  { href: '/level2/jamu', label: 'Lv 2: Jamu' },
  { href: '/level2/ngolah', label: 'Lv 2: Ngolah' },
  { href: '/level2/ngunjuk', label: 'Lv 2: Ngunjuk' },
  { href: '/level2/gladhen-jamu', label: 'Lv 2: Gladhen Jamu' },
  { href: '/level2/grojogan', label: 'Lv 2: Grojogan' },
  { href: '/level2/grojogan-resi', label: 'Lv 2: Grojogan Resi' },
  { href: '/level2/pungkasan', label: 'Lv 2: Pungkasan' },
  { href: '/level3', label: 'Lv 3: Intro' },
  { href: '/level3/nulis', label: 'Lv 3: Nulis' },
  { href: '/level3/simpanan', label: 'Lv 3: Simpanan' },
  { href: '/level3/apresiasi', label: 'Lv 3: Apresiasi' },
  { href: '/level3/piyeulan', label: 'Lv 3: Piyeulan' },
  { href: '/level3/piwulang', label: 'Lv 3: Piwulang' },
];

/**
 * Fetches global teacher lock override (`unlock_all_levels`) from `game_access_settings`.
 */
export async function fetchUnlockAllSetting(supabase) {
  try {
    const { data, error } = await supabase
      .from('game_access_settings')
      .select('unlock_all_levels')
      .eq('id', 1)
      .maybeSingle();
    if (error) return false;
    return Boolean(data?.unlock_all_levels);
  } catch {
    return false;
  }
}

/**
 * Fetches current logged-in student's progress directly from Supabase filtered by user.id.
 * Every student's answers & unlocks are strictly isolated per user account.
 */
export async function fetchStudentProgress(supabase) {
  try {
    const [{ data: { user } }, unlockAll] = await Promise.all([
      supabase.auth.getUser(),
      fetchUnlockAllSetting(supabase),
    ]);

    if (!user) {
      return {
        loggedIn: false,
        userId: null,
        role: null,
        isStaff: false,
        unlockAll,
        profile: null,
        isLevel1Done: false,
        isLevel2Done: false,
        hasReachedGrojogan: false,
        completedMissions: [],
      };
    }

    const [profRes, lv1Res, lv2OriRes, lv2NanjakRes, lv3NulisRes] = await Promise.all([
      supabase
        .from('profiles')
        .select('role, nama_lengkap, nomor_induk')
        .eq('id', user.id)
        .maybeSingle(),
      supabase
        .from('level1_essay_answers')
        .select('tokoh1_answer, tokoh2_answer, tokoh3_answer, tokoh4_answer')
        .eq('user_id', user.id)
        .maybeSingle(),
      supabase
        .from('level2_orientasi_results')
        .select('is_completed, completed_missions')
        .eq('user_id', user.id)
        .maybeSingle(),
      supabase
        .from('level2_nanjak_answers')
        .select('answer, gladhen_answer, mudhun_answer')
        .eq('user_id', user.id)
        .maybeSingle(),
      supabase
        .from('level3_nulis_answers')
        .select('narasi')
        .eq('user_id', user.id)
        .maybeSingle(),
    ]);

    const profile = profRes?.data || null;
    const lv1 = lv1Res?.data || null;
    const lv2Ori = lv2OriRes?.data || null;
    const lv2Nanjak = lv2NanjakRes?.data || null;
    const lv3Nulis = lv3NulisRes?.data || null;

    const role = profile?.role || 'murid';
    const isStaff = role === 'guru' || role === 'admin';

    const isLevel1Done = Boolean(
      lv1?.tokoh1_answer?.trim() &&
        lv1?.tokoh2_answer?.trim() &&
        lv1?.tokoh3_answer?.trim() &&
        lv1?.tokoh4_answer?.trim()
    );

    const completedMissions = Array.isArray(lv2Ori?.completed_missions)
      ? lv2Ori.completed_missions
      : [];

    const hasReachedGrojogan =
      isLevel1Done &&
      (completedMissions.includes('grojogan') ||
        completedMissions.includes('pungkasan') ||
        Boolean(lv2Nanjak?.mudhun_answer?.trim()));

    const isLevel2Done =
      isLevel1Done &&
      (completedMissions.includes('pungkasan') || Boolean(lv3Nulis?.narasi?.trim()));

    return {
      loggedIn: true,
      userId: user.id,
      role,
      isStaff,
      unlockAll,
      profile,
      isLevel1Done,
      isLevel2Done,
      hasReachedGrojogan,
      completedMissions,
    };
  } catch (err) {
    console.error('Failed fetching student progress:', err);
    return {
      loggedIn: false,
      userId: null,
      role: null,
      isStaff: false,
      unlockAll: false,
      profile: null,
      isLevel1Done: false,
      isLevel2Done: false,
      hasReachedGrojogan: false,
      completedMissions: [],
    };
  }
}

/**
 * Checks whether the current student may enter `targetPath`, or returns a lock alert descriptor.
 */
export function checkSceneAccess(targetPath, progress) {
  const path = String(targetPath || '/').split('?')[0];

  const protectedPrefixes = ['/beranda', '/peta', '/level1', '/level2', '/level3', '/profile'];
  const requiresAuth = protectedPrefixes.some(
    (prefix) => path === prefix || path.startsWith(`${prefix}/`)
  );

  if (!progress?.loggedIn && requiresAuth) {
    return {
      allowed: false,
      title: 'Mlebu Dhisik!',
      message: 'Mangga login minangka Siswa dhisik kanggo mbukak adegan iki.',
      actionHref: '/login?role=murid',
      actionLabel: 'Mlebu Siswa ➜',
    };
  }

  if (progress?.isStaff || progress?.unlockAll) {
    return { allowed: true };
  }

  if (path === '/level3/simpanan') {
    if (!progress?.isLevel1Done) {
      return {
        allowed: false,
        title: 'Jurnal Isih Digembok!',
        message:
          'Rampungake lan simpen wangsulan 4 tokoh ing Level 1 dhisik kanggo mbukak Jurnal Simpanan Jawaban.',
        actionHref: '/level1',
        actionLabel: 'Bukak Level 1 ➜',
      };
    }
    return { allowed: true };
  }

  if (path === '/level2/grojogan' || path.startsWith('/level2/grojogan/')) {
    if (!progress?.isLevel1Done) {
      return {
        allowed: false,
        title: 'Adegan Grojogan (Level 2) Isih Digembok!',
        message:
          'Level 2 isih digembok. Rampungake lan simpen wangsulan 4 tokoh ing Level 1 dhisik!',
        actionHref: '/level1',
        actionLabel: 'Bukak Level 1 ➜',
      };
    }
    if (!progress?.hasReachedGrojogan) {
      return {
        allowed: false,
        title: 'Adegan Grojogan Isih Digembok!',
        message:
          'Rampungake lelampahan Level 2 nganti Gladhen Jamu dhisik sadurunge mbukak Grojogan.',
        actionHref: '/level2',
        actionLabel: 'Terusake Level 2 ➜',
      };
    }
    return { allowed: true };
  }

  if (path === '/level2' || path.startsWith('/level2/')) {
    if (!progress?.isLevel1Done) {
      return {
        allowed: false,
        title: 'Level 2 Isih Digembok!',
        message:
          'Rampungake lan simpen wangsulan 4 tokoh ing Level 1 dhisik kanggo mbukak Level 2.',
        actionHref: '/level1',
        actionLabel: 'Bukak Level 1 ➜',
      };
    }
    return { allowed: true };
  }

  if (path === '/level3' || path.startsWith('/level3/')) {
    if (!progress?.isLevel1Done) {
      return {
        allowed: false,
        title: 'Level 3 Isih Digembok!',
        message: 'Rampungake Level 1 lan Level 2 dhisik sadurunge mlebu menyang Level 3!',
        actionHref: '/level1',
        actionLabel: 'Bukak Level 1 ➜',
      };
    }
    if (!progress?.isLevel2Done) {
      return {
        allowed: false,
        title: 'Level 3 Isih Digembok!',
        message:
          'Rampungake lelampahan Level 2 nganti tekan Pungkasan dhisik kanggo mbukak Level 3!',
        actionHref: '/level2',
        actionLabel: 'Terusake Level 2 ➜',
      };
    }
    return { allowed: true };
  }

  return { allowed: true };
}

/**
 * React hook for guarded scene navigation across top navbars, maps, and menus.
 */
export function useStudentProgress() {
  const router = useRouter();
  const [supabase] = useState(() => createClient());
  const [progress, setProgress] = useState(null);
  const [loadingProgress, setLoadingProgress] = useState(true);
  const [lockAlert, setLockAlert] = useState(null);

  const refreshProgress = useCallback(async () => {
    setLoadingProgress(true);
    const data = await fetchStudentProgress(supabase);
    setProgress(data);
    setLoadingProgress(false);
    return data;
  }, [supabase]);

  useEffect(() => {
    refreshProgress();
  }, [refreshProgress]);

  const navigateGuarded = useCallback(
    async (href) => {
      const latest = progress ?? (await refreshProgress());
      const check = checkSceneAccess(href, latest);
      if (check.allowed) {
        router.push(href);
      } else {
        setLockAlert(check);
      }
    },
    [progress, refreshProgress, router]
  );

  const clearLockAlert = useCallback(() => setLockAlert(null), []);

  return {
    progress,
    loadingProgress,
    refreshProgress,
    navigateGuarded,
    lockAlert,
    clearLockAlert,
  };
}
