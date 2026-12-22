import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { derive, newCode, open, seal } from './crypto';
import { dropCode, readCode, writeCode } from './secure';
import type { State } from './types';

const FILE = 'varis.kasa.v1';
export const EMPTY: State = { name: '', email: null, days: 30, paused: false, items: [], contacts: [], remote: null, dirty: false, lastSync: 0, askedReview: false, purchasedCache: false, lock: true };
let state: State = EMPTY;
let keys: { code: string; auth: string; vault: string } | null = null;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

export const getState = () => state;
export const getKeys = () => keys;
let writing: Promise<void> = Promise.resolve();
function save() {
  const snap = state, k = keys;
  if (!k) return writing;
  writing = writing.then(async () => AsyncStorage.setItem(FILE, await seal(k.vault, snap))).catch(() => {});
  return writing;
}
export function setState(p: Partial<State>) {
  state = { ...state, ...p };
  emit();
  return save();
}
/** Kasada içerik değişikliği: sunucuya yeniden gönderilecek diye işaretlenir */
export const change = (p: Partial<State>) => setState({ ...p, dirty: true });
export const useStore = <T,>(sel: (s: State) => T): T => useSyncExternalStore((cb) => (subs.add(cb), () => { subs.delete(cb); }), () => sel(state), () => sel(state));

async function useCode(code: string) {
  keys = { code, auth: await derive('kimlik', code), vault: await derive('kasa', code) };
}
/** 'ok' = kasa açıldı, 'yeni' = hiç kasa yok, 'kod' = kod duruyor ama veri yok (uygulama silinip yeniden kurulmuş) */
export async function loadState(): Promise<'ok' | 'yeni' | 'kod'> {
  const code = await readCode();
  if (!code) return 'yeni';
  await useCode(code);
  const box = await AsyncStorage.getItem(FILE);
  if (!box) return 'kod';
  state = { ...EMPTY, ...(await open<State>(keys!.vault, box)) };
  emit();
  return 'ok';
}
export const makeCode = () => newCode(24);
export async function createVault(code: string, data: Partial<State>) {
  await useCode(code);
  await writeCode(code);
  state = { ...EMPTY, ...data };
  emit();
  await save();
}
export async function tryCode<T>(code: string, fn: (auth: string, vaultKey: string) => Promise<T>) {
  return fn(await derive('kimlik', code), await derive('kasa', code));
}
export async function wipe() {
  await writing;
  await AsyncStorage.removeItem(FILE);
  await dropCode();
  keys = null;
  state = EMPTY;
  emit();
}
