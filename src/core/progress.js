import { useCallback, useEffect, useState } from 'react';
import { load, save } from './storage.js';
import { track } from './analytics.js';

// Offline-first progress store. Shape is sync-ready: push the whole object (or a diff)
// to POST /api/progress when accounts are added (see docs/TECH_STACK.md → Backend).
const KEY = 'vetcare3d.progress.v1';
const empty = () => ({ explored: {}, playbooks: {}, quizzes: [], sessions: [], updatedAt: Date.now() });

let state = load(KEY, empty());
const subs = new Set();
function commit(next) {
  state = { ...next, updatedAt: Date.now() };
  save(KEY, state);
  subs.forEach((f) => f(state));
}

export function markExplored(packId, structureId) {
  const set = new Set(state.explored[packId] || []);
  if (set.has(structureId)) return;
  set.add(structureId);
  commit({ ...state, explored: { ...state.explored, [packId]: [...set] } });
}

export function toggleStep(packId, playbookId, stepIndex) {
  const pk = state.playbooks[packId] || {};
  const pb = pk[playbookId] || { done: [], completedAt: null };
  const done = new Set(pb.done);
  done.has(stepIndex) ? done.delete(stepIndex) : done.add(stepIndex);
  commit({ ...state, playbooks: { ...state.playbooks, [packId]: { ...pk, [playbookId]: { ...pb, done: [...done] } } } });
}

export function completePlaybook(packId, playbookId, total) {
  const pk = state.playbooks[packId] || {};
  const pb = { done: [...Array(total).keys()], completedAt: Date.now() };
  commit({ ...state, playbooks: { ...state.playbooks, [packId]: { ...pk, [playbookId]: pb } } });
  track('playbook_complete', { packId, playbookId });
}

export function recordQuiz(packId, score, total, missed) {
  commit({ ...state, quizzes: [...state.quizzes, { packId, score, total, missed, at: Date.now() }].slice(-200) });
  track('quiz_complete', { packId, score, total });
}

export function recordSession(packId, startedAt, structuresViewed) {
  if (!structuresViewed) return;
  commit({ ...state, sessions: [...state.sessions, { packId, startedAt, endedAt: Date.now(), structuresViewed }].slice(-200) });
}

export function resetProgress() {
  commit(empty());
}

export function useProgress() {
  const [s, setS] = useState(state);
  useEffect(() => {
    subs.add(setS);
    return () => subs.delete(setS);
  }, []);
  return s;
}

export function useSessionTracker(packId) {
  const [start] = useState(Date.now());
  const [viewed] = useState(() => new Set());
  const view = useCallback((id) => viewed.add(id), [viewed]);
  useEffect(() => () => recordSession(packId, start, viewed.size), [packId, start, viewed]);
  return view;
}
