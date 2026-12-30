'use client';
import { useEffect, useState } from 'react';
import { api } from './api';

// Officer results for this trainer's tests, keyed by test id.
export function useResults() {
  const [state, setState] = useState({ results: {}, loading: true, error: '' });
  useEffect(() => {
    let active = true;
    api('/api/results').then(
      (results) => { if (active) setState({ results, loading: false, error: '' }); },
      (err) => { if (active) setState({ results: {}, loading: false, error: err.message }); },
    );
    return () => { active = false; };
  }, []);
  return state;
}
