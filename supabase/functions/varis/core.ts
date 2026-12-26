// Vâris sunucusu. Kasaların içeriğini OKUYAMAZ: yalnızca şifreli paketleri saklar, süreyi izler, e-posta gönderir.
// Akış: süre yaklaşınca sahibine 2 uyarı, süre dolunca son uyarı, son uyarıdan 48 saat sonra teslim.
// Son uyarı gerçekten gönderilemediyse teslim YAPILMAZ.
import { codeMail, finalMail, releaseMail, warnMail } from './mails.ts';

// deno-lint-ignore no-explicit-any
type Sql = any;
export type Mail = { to: string; toName?: string; subject: string; html: string; text: string };
export type Deps = { sql: Sql; send: (m: Mail) => Promise<boolean>; now: () => Date; ip: string };

const H = 3600e3, D = 24 * H;
export const GRACE_H = 48;
const MAX_CONTACTS = 10, MAX_PACKAGE = 200_000, MAX_VAULT = 1_000_000, KEEP_DAYS = 180;
const enc = new TextEncoder();
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
export const sha = async (s: string) => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
async function mac(secret: string, msg: string) {
  const k = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', k, enc.encode(msg)));
}
const same = (a: string, b: string) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
class Fail extends Error { code: string; status: number; constructor(code: string, status = 400) { super(code); this.code = code; this.status = status; } }
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const okMail = (s: unknown): string => {
  const e = String(s ?? '').trim().toLowerCase();
  if (e.length > 200 || !/^[^\s@<>"',;:()\\]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(e)) throw new Fail('eposta');
  return e;
};
/** Ada bağlantı ya da kod sokulamasın: yalnızca harf, boşluk, kesme, tire */
const okName = (s: unknown) => String(s ?? '').replace(/[^\p{L}\p{M} '’-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 40);
const okLang = (s: unknown) => (s === 'tr' ? 'tr' : 'en');

export async function handle(body: Record<string, any>, auth: string, d: Deps): Promise<Record<string, unknown>> { // deno-lint-ignore-line no-explicit-any
  const { sql } = d, now = d.now();
  const cfg = async (k: string) => (await sql`select v from varis_config where k = ${k}`)[0]?.v as string;
  const limit = async (key: string, max: number, ms: number) => {
    const k = key.includes(':') ? (await sha(key)).slice(0, 32) : key; // IP ve e-posta açık yazılmaz
    const [r] = await sql`select count(*)::int n from varis_events where k = ${k} and at > ${new Date(+now - ms)}`;
    if (r.n >= max) throw new Fail('cok_fazla', 429);
    await sql`insert into varis_events (k, at) values (${k}, ${now})`;
  };
  const post = async (kind: string, m: Mail) => {
    const ok = await d.send(m).catch(() => false);
    await sql`insert into varis_events (k, ok, at) values (${'posta:' + kind}, ${ok}, ${now})`;
    return ok;
  };
  const ackLink = async (id: string) => `buradayim=${id}.${await mac(await cfg('secret'), 'ack|' + id)}`;
  const openToken = async (c: any) => `${c.id}.${await mac(await cfg('secret'), `ac|${c.id}|${+new Date(c.released_at)}`)}`; // deno-lint-ignore-line no-explicit-any
  const sendRelease = async (c: any, acc: any) => { // deno-lint-ignore-line no-explicit-any
    const ok = await post(c.is_test ? 'deneme' : 'teslim', { to: c.email, toName: c.name, ...releaseMail(acc.lang, acc.name, c.name, `ac=${await openToken(c)}`, c.is_test) });
    if (ok) await sql`update varis_contacts set mails = mails + 1, mail_at = ${now} where id = ${c.id}`;
    return ok;
  };
  const status = async (id: string) => {
    const [a] = await sql`select * from varis_accounts where id = ${id}`;
    const cs = await sql`select id, released_at, opened_at from varis_contacts where account_id = ${id} and not is_test`;
    return { ok: true, email: a.email, bekleyen: a.email_new, days: a.days, state: a.state, last_seen: a.last_seen, deadline: new Date(+new Date(a.last_seen) + a.days * D), contacts: cs };
  };
  /** Sahibi geri geldi: sayaç başa döner, açılmamış teslimler geri çekilir */
  const checkIn = async (id: string) => {
    await sql`update varis_contacts set released_at = null, mails = 0, mail_at = null where account_id = ${id} and opened_at is null and not is_test`;
    await sql`update varis_accounts set last_seen = ${now}, stage = 0, stage_at = null, released_at = null, state = case when state = 'released' then 'active' else state end where id = ${id}`;
  };
  const byLink = async (t: unknown) => {
    const [id, m] = String(t ?? '').split('.');
    if (!UUID.test(id ?? '') || !m || !same(m, await mac(await cfg('secret'), 'ack|' + id))) throw new Fail('baglanti', 404);
    const [a] = await sql`select id from varis_accounts where id = ${id}`;
    if (!a) throw new Fail('baglanti', 404);
    return id;
  };

  switch (body.a) {
    case 'tik': {
      if (!same(String(body.k ?? ''), await cfg('cron'))) throw new Fail('yetki', 401);
      return await tick();
    }
    case 'posta_al': { // Gmail betiği iletiyi tek kullanımlık numarayla alır (2 dakika geçerli)
      if (!UUID.test(String(body.id ?? ''))) throw new Fail('baglanti', 404);
      const [p] = await sql`delete from varis_posta where id = ${body.id} and at > ${new Date(+now - 120e3)} returning ileti`;
      if (!p) throw new Fail('baglanti', 404);
      return { ok: true, ileti: p.ileti };
    }
    case 'ac': {
      await limit('ac:' + d.ip, 60, H);
      const [id, m] = String(body.t ?? '').split('.');
      if (!UUID.test(id ?? '') || !m) throw new Fail('baglanti', 404);
      const [c] = await sql`select c.*, a.name owner, a.lang from varis_contacts c join varis_accounts a on a.id = c.account_id where c.id = ${id} and c.released_at is not null`;
      if (!c || !same(await openToken(c), `${id}.${m}`)) throw new Fail('baglanti', 404);
      return { ok: true, owner: c.owner, name: c.name, package: c.package, test: c.is_test, lang: c.lang };
    }
    case 'acildi': { // paket doğru anahtarla çözülünce sayfa haber verir
      const [id, m] = String(body.t ?? '').split('.');
      if (!UUID.test(id ?? '') || !m) throw new Fail('baglanti', 404);
      const [c] = await sql`select * from varis_contacts where id = ${id} and released_at is not null`;
      if (!c || !same(await openToken(c), `${id}.${m}`)) throw new Fail('baglanti', 404);
      await sql`update varis_contacts set opened_at = coalesce(opened_at, ${now}) where id = ${id}`;
      return { ok: true };
    }
    case 'link_buradayim': {
      const id = await byLink(body.t);
      await checkIn(id);
      const s = await status(id);
      return { ok: true, deadline: s.deadline };
    }
    case 'link_sil': {
      await sql`delete from varis_accounts where id = ${await byLink(body.t)}`;
      return { ok: true };
    }
  }

  // Bundan sonrası uygulamanın kendisi: kurtarma kodundan türetilen kimlik
  if (!/^[0-9a-f]{64}$/.test(auth)) throw new Fail('yetki', 401);
  const authHash = await sha(auth);
  let [acc] = await sql`select * from varis_accounts where auth_hash = ${authHash}`;

  if (body.a === 'kayit') {
    const email = okMail(body.email), lang = okLang(body.lang);
    if (!acc) {
      await limit('kayit:' + d.ip, 10, D);
      [acc] = await sql`insert into varis_accounts (auth_hash, lang, name, last_seen) values (${authHash}, ${lang}, ${okName(body.name)}, ${now}) returning *`;
    }
    await limit('kod:' + acc.id, 5, D);
    await limit('kod:' + email, 5, D);
    await limit('kod', 120, D); // günlük ücretsiz kotanın çoğu uyarı ve teslimlere kalsın
    const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000).padStart(6, '0');
    await sql`update varis_accounts set email_new = ${email}, code_hash = ${await sha(acc.id + code)}, code_exp = ${new Date(+now + 30 * 60e3)}, code_try = 0, lang = ${lang} where id = ${acc.id}`;
    if (!(await post('kod', { to: email, ...codeMail(lang, code) }))) throw new Fail('posta', 502);
    return { ok: true };
  }
  if (!acc) throw new Fail('kasa_yok', 404);

  switch (body.a) {
    case 'dogrula': {
      if (!acc.email_new || !acc.code_hash || new Date(acc.code_exp) < now || acc.code_try >= 6) throw new Fail('kod_eski');
      await sql`update varis_accounts set code_try = code_try + 1 where id = ${acc.id}`;
      if (!same(await sha(acc.id + String(body.code ?? '').trim()), acc.code_hash)) throw new Fail('kod_yanlis');
      await sql`update varis_accounts set email = email_new, email_new = null, code_hash = null where id = ${acc.id}`;
      await checkIn(acc.id);
      return await status(acc.id);
    }
    case 'esitle': {
      const vault = String(body.vault ?? ''), list = Array.isArray(body.contacts) ? body.contacts : [];
      if (!vault || vault.length > MAX_VAULT || list.length > MAX_CONTACTS) throw new Fail('boyut');
      const days = Math.min(365, Math.max(7, Math.round(Number(body.days) || 30)));
      const rows = list.map((c: any) => { // deno-lint-ignore-line no-explicit-any
        const p = String(c.package ?? '');
        if (!UUID.test(c.id ?? '') || !p || p.length > MAX_PACKAGE) throw new Fail('boyut');
        return { id: c.id, name: okName(c.name) || '-', email: okMail(c.email), package: p };
      });
      await sql.begin(async (tx: Sql) => {
        const ids = rows.map((r: any) => r.id); // deno-lint-ignore-line no-explicit-any
        await tx`delete from varis_contacts where account_id = ${acc.id} and not is_test and id <> all(${ids}::uuid[])`;
        for (const r of rows) {
          await tx`insert into varis_contacts (id, account_id, name, email, package) values (${r.id}, ${acc.id}, ${r.name}, ${r.email}, ${r.package})
            on conflict (id) do update set name = excluded.name, email = excluded.email, package = excluded.package where varis_contacts.account_id = ${acc.id}`;
        }
        await tx`update varis_accounts set vault = ${vault}, days = ${days}, lang = ${okLang(body.lang)}, name = ${okName(body.name)}, state = case when state = 'released' then state when ${!!body.paused} then 'paused' else 'active' end where id = ${acc.id}`;
      });
      await checkIn(acc.id);
      return await status(acc.id);
    }
    case 'buradayim':
      await checkIn(acc.id);
      return await status(acc.id);
    case 'geri':
      return { ...(await status(acc.id)), vault: acc.vault };
    case 'deneme': {
      const p = String(body.package ?? '');
      if (!acc.email) throw new Fail('eposta_yok');
      if (!p || p.length > MAX_PACKAGE) throw new Fail('boyut');
      await limit('deneme:' + acc.id, 5, D);
      await limit('deneme', 60, D);
      await sql`delete from varis_contacts where account_id = ${acc.id} and is_test`;
      const [c] = await sql`insert into varis_contacts (id, account_id, name, email, package, is_test, released_at) values (${crypto.randomUUID()}, ${acc.id}, ${acc.name || '-'}, ${acc.email}, ${p}, true, ${now}) returning *`;
      if (!(await sendRelease(c, acc))) throw new Fail('posta', 502);
      return { ok: true };
    }
    case 'sil':
      await sql`delete from varis_accounts where id = ${acc.id}`;
      return { ok: true };
  }
  throw new Fail('istek');

  async function tick() {
    const out = { uyari: 0, son: 0, teslim: 0, hata: 0 };
    const live = await sql`select * from varis_accounts a where state = 'active' and email is not null
      and exists (select 1 from varis_contacts c where c.account_id = a.id and not c.is_test) and last_seen < ${new Date(+now - 3 * D)} order by last_seen limit 200`;
    for (const a of live) {
      const left = +new Date(a.last_seen) + a.days * D - +now;
      const first = Math.min(7 * D, (a.days * D) / 3);
      const setStage = async (n: number, kind: 'uyari' | 'son', m: { subject: string; html: string; text: string }) => {
        if (await post(kind, { to: a.email, toName: a.name, ...m })) {
          // Bu arada sahibi giriş yaptıysa (last_seen değiştiyse) aşama yazılmaz
          await sql`update varis_accounts set stage = ${n}, stage_at = ${now} where id = ${a.id} and last_seen = ${a.last_seen}`;
          out[kind]++;
        } else out.hata++;
      };
      const link = await ackLink(a.id), dl = new Date(+new Date(a.last_seen) + a.days * D);
      if (left <= 0) {
        if (a.stage < 3) await setStage(3, 'son', finalMail(a.lang, a.name, link, GRACE_H));
        else if (+now - +new Date(a.stage_at) >= GRACE_H * H) {
          const [ok] = await sql`update varis_accounts set state = 'released', released_at = ${now} where id = ${a.id} and state = 'active' and stage = 3 and last_seen = ${a.last_seen} returning id`;
          if (ok) await sql`update varis_contacts set released_at = ${now}, mails = 0, mail_at = null where account_id = ${a.id} and not is_test and opened_at is null`;
        }
      } else if (left <= 2 * D && a.stage < 2) await setStage(2, 'uyari', warnMail(a.lang, a.name, link, dl));
      else if (left <= first && a.stage < 1) await setStage(1, 'uyari', warnMail(a.lang, a.name, link, dl));
    }
    // Teslim: hemen, 3 gün ve 10 gün sonra (açılmadıysa). Gönderilemeyen her tikte yeniden denenir.
    const due = await sql`select c.*, a.lang, a.name owner from varis_contacts c join varis_accounts a on a.id = c.account_id
      where a.state = 'released' and c.released_at is not null and c.opened_at is null and not c.is_test and
        (c.mails = 0 or (c.mails = 1 and c.mail_at < ${new Date(+now - 3 * D)}) or (c.mails = 2 and c.mail_at < ${new Date(+now - 7 * D)})) order by c.mails, c.released_at limit 200`;
    for (const c of due) {
      if (await sendRelease(c, { lang: c.lang, name: c.owner })) {
        out.teslim++;
      } else out.hata++;
    }
    await sql`delete from varis_contacts where is_test and released_at < ${new Date(+now - D)}`;
    await sql`delete from varis_accounts where (state = 'released' and released_at < ${new Date(+now - KEEP_DAYS * D)}) or (email is null and created_at < ${new Date(+now - 7 * D)})`;
    await sql`delete from varis_posta where at < ${new Date(+now - H)}`;
    await sql`delete from varis_events where at < ${new Date(+now - 30 * D)}`;
    return { ok: true, ...out };
  }
}
export { Fail };
