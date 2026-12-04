'use client';
import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import {
  officers,
  initialOfficer,
  initialUserSkills,
  calculateGapScores,
  getRecommendations,
  sampleQuizzes,
  skills,
} from '@/data/mockData';
import { isSupabaseConfigured } from '@/lib/supabaseClient';
import {
  getProfile,
  upsertProfile,
  getOfficerSkills,
  saveOfficerSkill,
  getQuizzes,
  createQuiz,
  recordQuizAttempt,
  getQuizAttempts,
  getEnrolledCourses,
  enrollInCourse,
  getCurrentUserSession,
  subscribeToAuthChanges,
  signOutFromSupabase,
} from '@/lib/supabaseService';

const AppContext = createContext(null);

function generateSkillsForOfficer() {
  const base = {};
  skills.forEach((s) => {
    base[s] = Math.floor(Math.random() * 50) + 20;
  });
  return base;
}

export function AppProvider({ children }) {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [currentUserIndex, setCurrentUserIndex] = useState(0);
  const [currentUser, setCurrentUser] = useState({ ...initialOfficer });
  const [userSkills, setUserSkills] = useState({ ...initialUserSkills });
  const [quizHistory, setQuizHistory] = useState([]);
  const [generatedQuizzes, setGeneratedQuizzes] = useState([...sampleQuizzes]);
  const [enrolledCourses, setEnrolledCourses] = useState([]);
  const [apiKey, setApiKey] = useState(() => {
    if (typeof window !== 'undefined') {
      try {
        return localStorage.getItem('pariksha_gemini_key') || process.env.NEXT_PUBLIC_GEMINI_API_KEY || '';
      } catch {}
    }
    return process.env.NEXT_PUBLIC_GEMINI_API_KEY || '';
  });
  const [theme, setTheme] = useState(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('pariksha_theme');
        if (saved === 'light' || saved === 'dark') return saved;
      } catch {}
    }
    return 'dark';
  });
  const [searchQuery, setSearchQuery] = useState('');

  const t = useCallback((key, fallback) => fallback ?? key, []);
  const tSkill = useCallback((skillName) => skillName, []);

  // Sync theme attribute on mount/change
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const hydrateFromSupabase = useCallback(async (email) => {
    if (!isSupabaseConfigured || !email) return;
    try {
      const [profile, dbSkills, dbQuizzes, dbAttempts, dbEnrolled] = await Promise.all([
        getProfile(email),
        getOfficerSkills(email),
        getQuizzes(),
        getQuizAttempts(email),
        getEnrolledCourses(email),
      ]);

      if (profile) {
        setCurrentUser({
          id: profile.id || 1,
          name: profile.name || 'Officer',
          email: profile.email,
          role: profile.role || 'Statistical Officer',
          department: profile.department || 'Census Operations',
          cadre: profile.cadre || 'SSS',
          avatar: profile.avatar || 'SO',
          xp: profile.xp || 0,
          streak: profile.streak || 0,
        });
      }
      if (dbSkills && Object.keys(dbSkills).length > 0) {
        setUserSkills((prev) => ({ ...prev, ...dbSkills }));
      }
      if (dbQuizzes?.length > 0) {
        const sampleIds = new Set(sampleQuizzes.map((q) => q.id));
        const custom = dbQuizzes.filter((q) => !sampleIds.has(q.id));
        setGeneratedQuizzes([...custom, ...sampleQuizzes]);
      }
      if (dbAttempts?.length > 0) {
        setQuizHistory(dbAttempts);
      }
      if (dbEnrolled?.length > 0) {
        setEnrolledCourses(dbEnrolled);
      }
    } catch (err) {
      console.warn('Supabase hydration fallback:', err);
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    getCurrentUserSession().then((session) => {
      if (session?.user) {
        setIsLoggedIn(true);
        hydrateFromSupabase(session.user.email);
      }
    });
    const unsub = subscribeToAuthChanges((event, session) => {
      if (event === 'SIGNED_IN' && session?.user) {
        setIsLoggedIn(true);
        hydrateFromSupabase(session.user.email);
      } else if (event === 'SIGNED_OUT') {
        setIsLoggedIn(false);
      }
    });
    return () => unsub();
  }, [hydrateFromSupabase]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      try {
        localStorage.setItem('pariksha_theme', next);
      } catch {}
      return next;
    });
  }, []);

  const toggleMobileSidebar = useCallback(() => {
    setMobileSidebarOpen((prev) => !prev);
  }, []);

  const saveApiKey = useCallback((key) => {
    setApiKey(key);
    try {
      localStorage.setItem('pariksha_gemini_key', key);
    } catch {}
  }, []);

  const login = useCallback((userData) => {
    if (userData) {
      const initials = (userData.name || 'SO')
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2);

      const newUser = {
        ...initialOfficer,
        ...userData,
        avatar: userData.avatar || initials,
        xp: userData.xp ?? 0,
        streak: userData.streak ?? 1,
      };
      setCurrentUser(newUser);
      setUserSkills({ ...initialUserSkills });

      if (isSupabaseConfigured && userData.email) {
        hydrateFromSupabase(userData.email);
        if (userData.isNewSignup) {
          upsertProfile(newUser);
        }
      }
    }
    setIsLoggedIn(true);
  }, [hydrateFromSupabase]);

  const logout = useCallback(() => {
    if (isSupabaseConfigured) signOutFromSupabase();
    setIsLoggedIn(false);
  }, []);

  const switchOfficer = useCallback((index) => {
    const officer = officers[index];
    if (!officer) return;
    setCurrentUserIndex(index);
    setCurrentUser(officer);
    setUserSkills(generateSkillsForOfficer());
  }, []);

  const resetToZero = useCallback(() => {
    setCurrentUser({ ...initialOfficer });
    setUserSkills({ ...initialUserSkills });
    setQuizHistory([]);
    setEnrolledCourses([]);
  }, []);

  const updateUserProfile = useCallback((updates) => {
    setCurrentUser((prev) => {
      const updated = { ...prev, ...updates };
      if (isSupabaseConfigured && updated.email) upsertProfile(updated);
      return updated;
    });
  }, []);

  const gapData = calculateGapScores(userSkills, currentUser.role);
  const recommendations = getRecommendations(gapData.gapList);

  const updateSkillAfterQuiz = useCallback((skillName, scorePercent) => {
    setUserSkills((prev) => {
      const current = prev[skillName] || 0;
      const gain = Math.round((scorePercent / 100) * 18);
      const nextVal = Math.min(95, current + Math.max(3, gain));
      if (isSupabaseConfigured && currentUser?.email) {
        saveOfficerSkill(currentUser.email, skillName, nextVal);
      }
      return { ...prev, [skillName]: nextVal };
    });
    setCurrentUser((prev) => {
      const updated = { ...prev, xp: prev.xp + Math.round(scorePercent * 1.5) };
      if (isSupabaseConfigured && updated.email) upsertProfile(updated);
      return updated;
    });
  }, [currentUser.email]);

  const addQuizResult = useCallback((result) => {
    setQuizHistory((prev) => [result, ...prev]);
    if (isSupabaseConfigured && currentUser?.email) {
      recordQuizAttempt(currentUser.email, result);
    }
  }, [currentUser.email]);

  const addGeneratedQuiz = useCallback((quiz) => {
    setGeneratedQuizzes((prev) => [quiz, ...prev]);
    if (isSupabaseConfigured) createQuiz(quiz);
  }, []);

  const enrollCourse = useCallback((courseId) => {
    setEnrolledCourses((prev) => {
      if (prev.includes(courseId)) return prev;
      if (isSupabaseConfigured && currentUser?.email) {
        enrollInCourse(currentUser.email, courseId);
      }
      return [...prev, courseId];
    });
  }, [currentUser.email]);

  return (
    <AppContext.Provider
      value={{
        isLoggedIn,
        login,
        logout,
        mobileSidebarOpen,
        toggleMobileSidebar,
        currentUser,
        currentUserIndex,
        switchOfficer,
        resetToZero,
        updateUserProfile,
        officers,
        userSkills,
        gapData,
        recommendations,
        quizHistory,
        addQuizResult,
        updateSkillAfterQuiz,
        generatedQuizzes,
        addGeneratedQuiz,
        enrolledCourses,
        enrollCourse,
        apiKey,
        saveApiKey,
        theme,
        toggleTheme,
        searchQuery,
        setSearchQuery,
        t,
        tSkill,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
