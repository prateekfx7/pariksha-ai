'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  officers, initialOfficer, initialUserSkills, calculateGapScores, getRecommendations, sampleQuizzes,
} from '@/data/mockData';
import { api } from '@/lib/api';
import { gradeAnswers, nextSkillLevel, xpForAttempt } from '@/lib/scoring';

const AppContext = createContext(null);
const DEMO_KEY = 'pariksha_demo';

const store = {
  get(key) { try { return localStorage.getItem(key); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(key, value); return true; } catch { return false; } },
  remove(key) { try { localStorage.removeItem(key); } catch { /* storage is blocked */ } },
};

const initials = (name) => (name || 'SO').split(/\s+/).map((n) => n[0]).join('').toUpperCase().slice(0, 2);
const withAvatar = (user) => ({ ...user, avatar: initials(user.name) });
const passthrough = (key, fallback) => fallback ?? key;

const emptyState = {
  user: withAvatar(initialOfficer), skills: { ...initialUserSkills }, quizzes: [], attempts: [], enrolled: [],
};

export function AppProvider({ children }) {
  // 'loading' until the first session check finishes, then 'out', 'account' or 'demo'
  const [mode, setMode] = useState('loading');
  const [data, setData] = useState(emptyState);
  const [server, setServer] = useState({ dbConfigured: false, serverKey: false });
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [apiKey, setApiKey] = useState('');
  const [theme, setTheme] = useState('light');
  const [searchQuery, setSearchQuery] = useState('');

  const adopt = useCallback((state, nextMode) => {
    setData({
      user: withAvatar(state.user),
      skills: { ...initialUserSkills, ...state.skills },
      quizzes: state.quizzes || [],
      attempts: state.attempts || [],
      enrolled: state.enrolled || [],
    });
    setMode(nextMode);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      const savedTheme = store.get('pariksha_theme') === 'dark' ? 'dark' : 'light';
      const savedKey = store.get('pariksha_gemini_key') || '';
      let me = null;
      try { me = await api('/api/me'); } catch { /* offline: the demo still works */ }
      if (!active) return;
      setTheme(savedTheme);
      setApiKey(savedKey);
      if (me) setServer({ dbConfigured: me.dbConfigured, serverKey: me.serverKey });
      if (me?.user) return adopt(me, 'account');
      try {
        const demo = JSON.parse(store.get(DEMO_KEY));
        if (demo?.user) return adopt(demo, 'demo');
      } catch { store.remove(DEMO_KEY); }
      setMode('out');
    })();
    return () => { active = false; };
  }, [adopt]);

  useEffect(() => {
    if (mode !== 'loading') document.documentElement.setAttribute('data-theme', theme);
  }, [theme, mode]);

  // Demo data lives only in this browser.
  useEffect(() => {
    if (mode === 'demo') store.set(DEMO_KEY, JSON.stringify(data));
  }, [mode, data]);

  const login = useCallback(async (credentials) => {
    adopt(await api('/api/auth/login', { body: credentials }), 'account');
  }, [adopt]);

  const signup = useCallback(async (details) => {
    adopt(await api('/api/auth/signup', { body: details }), 'account');
  }, [adopt]);

  const startDemo = useCallback(() => {
    adopt({
      user: { ...officers[0] },
      skills: { 'Survey Design': 62, 'GIS & Spatial Analysis': 28, 'Data Science & Analytics': 51, 'AI & Machine Learning': 34, 'Statistical Methods': 70, 'Data Governance': 46 },
    }, 'demo');
  }, [adopt]);

  const logout = useCallback(async () => {
    if (mode === 'account') await api('/api/auth/logout', { method: 'POST' });
    store.remove(DEMO_KEY);
    setData(emptyState);
    setMode('out');
  }, [mode]);

  const switchOfficer = useCallback((index) => {
    if (mode !== 'demo' || !officers[index]) return;
    setData((d) => ({ ...d, user: { ...officers[index] } }));
  }, [mode]);

  const updateUserProfile = useCallback(async (updates) => {
    if (mode === 'account') await api('/api/me', { method: 'PATCH', body: updates });
    setData((d) => ({ ...d, user: withAvatar({ ...d.user, ...updates }) }));
  }, [mode]);

  const resetToZero = useCallback(async () => {
    if (mode === 'account') await api('/api/me', { method: 'DELETE' });
    setData((d) => ({ ...d, user: { ...d.user, xp: 0 }, skills: { ...initialUserSkills }, attempts: [], enrolled: [] }));
  }, [mode]);

  const saveQuiz = useCallback(async (quiz) => {
    const saved = mode === 'account'
      ? await api('/api/quizzes', { body: quiz })
      : {
        ...quiz,
        id: `demo-${crypto.randomUUID()}`,
        difficulty: 'Mixed',
        questionCount: quiz.questions.length,
        questions: quiz.questions.map((q, i) => ({ id: i + 1, ...q })),
        createdAt: new Date().toISOString(),
      };
    setData((d) => ({ ...d, quizzes: [saved, ...d.quizzes] }));
    return saved;
  }, [mode]);

  // answers[i] is the chosen option for question i, or null
  const submitAttempt = useCallback(async (quiz, answers) => {
    let result;
    if (mode === 'account') {
      result = await api('/api/attempts', { body: { quizId: quiz.id, answers } });
    } else {
      const total = quiz.questions.length;
      const correct = gradeAnswers(quiz.questions, answers);
      const scorePercent = Math.round((correct / total) * 100);
      const previousLevel = data.skills[quiz.skill] || 0;
      result = {
        attempt: {
          id: crypto.randomUUID(), quizId: quiz.id, quizTitle: quiz.title, skill: quiz.skill,
          score: correct, totalQuestions: total, scorePercent, completedAt: new Date().toISOString(),
        },
        previousLevel,
        level: nextSkillLevel(previousLevel, (correct / total) * 100, total),
        xp: (data.user.xp || 0) + xpForAttempt(correct),
      };
    }
    setData((d) => ({
      ...d,
      user: { ...d.user, xp: result.xp },
      skills: { ...d.skills, [quiz.skill]: result.level },
      attempts: [result.attempt, ...d.attempts],
    }));
    return result;
  }, [mode, data]);

  const enrollCourse = useCallback(async (courseId) => {
    if (mode === 'account') await api('/api/enrollments', { body: { courseId } });
    setData((d) => (d.enrolled.includes(courseId) ? d : { ...d, enrolled: [...d.enrolled, courseId] }));
  }, [mode]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      store.set('pariksha_theme', next);
      return next;
    });
  }, []);

  const saveApiKey = useCallback((key) => {
    setApiKey(key);
    if (key) store.set('pariksha_gemini_key', key);
    else store.remove('pariksha_gemini_key');
  }, []);

  const gapData = useMemo(() => calculateGapScores(data.skills, data.user.role), [data.skills, data.user.role]);
  const recommendations = useMemo(() => getRecommendations(gapData.gapList), [gapData]);
  const generatedQuizzes = useMemo(() => [...data.quizzes, ...sampleQuizzes], [data.quizzes]);

  return (
    <AppContext.Provider
      value={{
        ready: mode !== 'loading',
        isLoggedIn: mode === 'account' || mode === 'demo',
        isDemo: mode === 'demo',
        ...server,
        login, signup, startDemo, logout,
        mobileSidebarOpen,
        toggleMobileSidebar: () => setMobileSidebarOpen((v) => !v),
        currentUser: data.user,
        currentUserIndex: Math.max(0, officers.findIndex((o) => o.id === data.user.id)),
        officers, switchOfficer, updateUserProfile, resetToZero,
        userSkills: data.skills, gapData, recommendations,
        quizHistory: data.attempts,
        generatedQuizzes, saveQuiz, submitAttempt,
        enrolledCourses: data.enrolled, enrollCourse,
        aiAvailable: Boolean(apiKey) || (server.serverKey && mode === 'account'),
        apiKey, saveApiKey, theme, toggleTheme, searchQuery, setSearchQuery,
        t: passthrough, tSkill: passthrough,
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
