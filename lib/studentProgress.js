'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

/**
 * Fetches current logged-in student's progress directly from Supabase filtered by user.id.
 * Every student's answers & unlocks are strictly isolated per user account.
 */
export async function fetchStudentProgress(supabase) {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return {
        loggedIn: false,
        userId: null,
        role: null,
        isStaff: false,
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

  if (progress?.isStaff) {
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
