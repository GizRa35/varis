import { ANON, API } from './config';
import { derive, open, seal } from './crypto';
import { L, lang } from './i18n';
import { schedule } from './notify';
import { getKeys, getState, setState, tryCode } from './store';
import type { Contact, Item, State } from './types';

export class ApiError extends Error { code: string; constructor(code: string) { super(code); this.code = code; } }
type Status = { email: string | null; days: number; state: 'active' | 'paused' | 'released'; deadline: string; contacts: { id: string; opened_at: string | null }[] };
async function call<T>(a: string, body: object = {}, auth = getKeys()?.auth ?? ''): Promise<T> {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 25000);
  let r: Response;
  try {
    r = await fetch(API, { method: 'POST', signal: ctl.signal, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ANON}`, 'x-varis': auth }, body: JSON.stringify({ a, ...body }) });
  } catch {
    throw new ApiError('ag');
  } finally {
    clearTimeout(t);
  }
  const d = await r.json().catch(() => ({ error: 'sunucu' }));
  if (!r.ok) throw new ApiError(d.error ?? 'sunucu');
  return d as T;
}
export const errText = (e: unknown) => {
  const M: Record<string, string> = {
    ag: L('İnternete ulaşılamadı. Bağlantını kontrol edip yeniden dene.', 'No internet connection. Check it and try again.'),
    eposta: L('E-posta adresi geçerli görünmüyor.', 'That email address doesn’t look valid.'),
    kod_yanlis: L('Kod yanlış. E-postadaki 6 haneyi yaz.', 'Wrong code. Enter the 6 digits from the email.'),
    kod_eski: L('Kodun süresi doldu. Yeni kod iste.', 'The code has expired. Ask for a new one.'),
    cok_fazla: L('Çok fazla deneme yapıldı. Yarın yeniden dene.', 'Too many attempts. Try again tomorrow.'),
    posta: L('E-posta şu an gönderilemedi. Birazdan yeniden dene.', 'The email couldn’t be sent right now. Try again shortly.'),
    kasa_yok: L('Bu kodla kayıtlı bir kasa bulunamadı.', 'No vault was found for this code.'),
    boyut: L('Kayıtlar çok büyük. Uzun notları kısalt.', 'Your records are too large. Shorten long notes.'),
  };
  return M[e instanceof ApiError ? e.code : ''] ?? L('Bir sorun oluştu. Birazdan yeniden dene.', 'Something went wrong. Try again shortly.');
};
const absorb = (s: Status, extra: Partial<State> = {}) => {
  const deadline = +new Date(s.deadline);
  setState({ email: s.email, remote: { state: s.state, deadline, opened: s.contacts.filter((c) => c.opened_at).map((c) => c.id) }, lastSync: Date.now(), ...extra });
  schedule();
};
export const itemsFor = (items: Item[], c: Contact) => items.filter((i) => !i.to || i.to.includes(c.id));
const pack = async (c: Contact, s: State) => seal(await derive('paket', c.code), { v: 1, owner: s.name, name: c.name, date: Date.now(), items: itemsFor(s.items, c).map(({ kind, title, fields }) => ({ kind, title, fields })) });
/** Yedek: kurtarma koduyla şifreli; kişilerin anahtarları da içinde, sunucu okuyamaz */
const backup = (s: State) => seal(getKeys()!.vault, { name: s.name, days: s.days, paused: s.paused, items: s.items, contacts: s.contacts, lock: s.lock });

export const requestCode = (email: string) => call('kayit', { email, lang, name: getState().name });
export async function confirmCode(code: string) {
  absorb(await call<Status>('dogrula', { code }), { dirty: true }); // boş kasa da yedeklensin
  await sync();
}
let running: Promise<void> | null = null;
/** Değişiklik varsa kasayı gönderir, yoksa "buradayım" der. İkisi de sayacı başa alır. */
export function sync(): Promise<void> {
  running ??= (async () => {
    try {
      const s = getState();
      if (!s.email) return;
      if (s.dirty || !s.lastSync) {
        const contacts = [];
        for (const c of s.contacts) contacts.push({ id: c.id, name: c.name, email: c.email, package: await pack(c, s) });
        const r = await call<Status>('esitle', { vault: await backup(s), contacts, days: s.days, lang, name: s.name, paused: s.paused || !s.items.length });
        const same = getState();
        absorb(r, { dirty: !(same.items === s.items && same.contacts === s.contacts && same.days === s.days && same.paused === s.paused && same.name === s.name) });
      } else absorb(await call<Status>('buradayim'));
    } catch (e) {
      // Kasa e-postadaki bağlantıyla silinmişse yeniden kurulabilsin
      if (e instanceof ApiError && e.code === 'kasa_yok') setState({ email: null, remote: null, lastSync: 0, dirty: true });
      throw e;
    }
  })().finally(() => { running = null; });
  return running;
}
export const restoreVault = (code: string) =>
  tryCode(code, async (auth, key) => {
    const r = await call<Status & { vault: string | null }>('geri', {}, auth);
    if (!r.vault) throw new ApiError('kasa_yok');
    return { ...(await open<Partial<State>>(key, r.vault)), email: r.email, dirty: false, lastSync: Date.now() } as Partial<State>;
  });
export async function sendTest(c: Contact) {
  await call('deneme', { package: await pack(c, getState()) });
}
export const deleteRemote = () => call('sil').catch((e) => { if (!(e instanceof ApiError && e.code === 'kasa_yok')) throw e; });
