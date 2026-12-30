'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { calculateGaps } from '@/data/skills';
import { api } from '@/lib/api';

const AppContext = createContext(null);
const empty = { user: null, skills: {}, measured: {}, mistakes: {}, quizzes: [], attempts: [], enrolled: [] };

export function AppProvider({ children }) {
  const [ready, setReady] = useState(false);
  const [offline, setOffline] = useState(false);
  const [data, setData] = useState(empty);
  const [server, setServer] = useState({ dbConfigured: true, serverAi: null, googleReady: false });

  const adopt = useCallback((state) => setData({ ...empty, ...state }), []);

  useEffect(() => {
    let active = true;
    (async () => {
      let me = null;
      try { me = await api('/api/me'); } catch { /* shown on the sign-in page */ }
      if (!active) return;
      // Earlier versions kept a personal AI key in the browser.
      try { localStorage.removeItem('pariksha_gemini_key'); } catch { /* storage is blocked */ }
      setOffline(!me);
      if (me) {
        const { dbConfigured, serverAi, googleReady, ...state } = me;
        setServer({ dbConfigured, serverAi, googleReady });
        if (state.user) adopt(state);
      }
      setReady(true);
    })();
    return () => { active = false; };
  }, [adopt]);

  const login = useCallback(async (body) => adopt(await api('/api/auth/login', { body })), [adopt]);
  const signup = useCallback(async (body) => adopt(await api('/api/auth/signup', { body })), [adopt]);
  const logout = useCallback(async () => {
    await api('/api/auth/logout', { method: 'POST' });
    setData(empty);
  }, []);

  const updateProfile = useCallback(async (updates) => {
    await api('/api/me', { method: 'PATCH', body: updates });
    setData((d) => ({ ...d, user: { ...d.user, ...updates } }));
  }, []);

  const clearResults = useCallback(async () => {
    adopt(await api('/api/me', { method: 'DELETE' }));
  }, [adopt]);

  const saveQuiz = useCallback(async (quiz) => {
    const saved = await api('/api/quizzes', { body: quiz });
    setData((d) => ({ ...d, quizzes: [saved, ...d.quizzes] }));
    return saved;
  }, []);

  // answers[i] is the chosen option for question i, or null
  const submitAttempt = useCallback(async (quiz, answers, seconds) => {
    const result = await api('/api/attempts', { body: { quizId: quiz.id, answers, seconds } });
    setData((d) => ({
      ...d,
      user: { ...d.user, xp: result.xp },
      ...(!result.practice && {
        skills: { ...d.skills, [quiz.skill]: result.level },
        measured: { ...d.measured, [quiz.skill]: result.attempt.completedAt },
      }),
      mistakes: result.mistakes,
      attempts: [result.attempt, ...d.attempts],
      quizzes: d.quizzes.map((q) => (q.id === quiz.id ? result.quiz : q)),
    }));
    return result;
  }, []);

  const submitDiagnostic = useCallback(async (answers, seconds) => {
    const result = await api('/api/diagnostic', { body: { answers, seconds } });
    adopt(result.state);
    return result;
  }, [adopt]);

  const setCourseSaved = useCallback(async (courseId, saved) => {
    await api('/api/enrollments', { body: { courseId, saved } });
    setData((d) => ({ ...d, enrolled: saved ? [...new Set([...d.enrolled, courseId])] : d.enrolled.filter((id) => id !== courseId) }));
  }, []);

  const joinTest = useCallback(async (code) => {
    const quiz = await api('/api/join', { body: { code } });
    setData((d) => ({ ...d, quizzes: [quiz, ...d.quizzes.filter((q) => q.id !== quiz.id)] }));
  }, []);

  const startPractice = useCallback(async (skill) => {
    const quiz = await api('/api/practice', { body: { skill } });
    setData((d) => ({ ...d, quizzes: [quiz, ...d.quizzes.filter((q) => q.engine !== 'practice' || q.skill !== skill || d.attempts.some((a) => a.quizId === q.id))] }));
    return quiz;
  }, []);

  const shareTest = useCallback(async (id, options) => {
    const change = await api(`/api/quizzes/${id}/share`, { body: options });
    setData((d) => ({ ...d, quizzes: d.quizzes.map((q) => (q.id === id ? { ...q, ...change } : q)) }));
  }, []);

  const role = data.user?.role;
  const gaps = useMemo(() => calculateGaps(data.skills, role), [data.skills, role]);

  return (
    <AppContext.Provider
      value={{
        ready, offline, ...server, ...data, gaps,
        login, signup, logout, updateProfile, clearResults,
        saveQuiz, submitAttempt, submitDiagnostic, setCourseSaved,
        joinTest, shareTest, startPractice,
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
