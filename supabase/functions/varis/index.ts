import postgres from 'npm:postgres@3.4.5';
import { Fail, handle, type Mail } from './core.ts';

const sql = postgres(Deno.env.get('SUPABASE_DB_URL')!, { max: 2, prepare: false, idle_timeout: 20 });
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-varis', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };

/** Gönderen adres: BREVO_FROM yoksa Brevo hesabındaki doğrulanmış ilk adres */
let sender: string | undefined = Deno.env.get('BREVO_FROM');
async function findSender(key: string): Promise<string | undefined> {
  const r = await fetch('https://api.brevo.com/v3/senders', { headers: { 'api-key': key } });
  if (!r.ok) { console.error('brevo gonderen', r.status, (await r.text()).slice(0, 200)); return undefined; }
  const d = await r.json();
  return (d.senders ?? []).find((s: { active: boolean; email: string }) => s.active)?.email;
}
/** Brevo ile e-posta. Gizli değer: BREVO_KEY */
async function send(m: Mail): Promise<boolean> {
  const key = Deno.env.get('BREVO_KEY')?.trim();
  if (!key) return false;
  const from = (sender ??= await findSender(key));
  if (!from) return false;
  const r = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': key, 'content-type': 'application/json' },
    body: JSON.stringify({ sender: { name: 'Vâris', email: from }, to: [{ email: m.to, ...(m.toName ? { name: m.toName } : {}) }], subject: m.subject, htmlContent: m.html, textContent: m.text }),
  });
  if (!r.ok) console.error('brevo', r.status, (await r.json().catch(() => ({}))).code);
  return r.ok;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
  const json = (b: unknown, status = 200) => Response.json(b, { status, headers: { ...CORS, 'Cache-Control': 'no-store' } });
  try {
    const text = await req.text();
    if (text.length > 3_500_000) return json({ error: 'boyut' }, 413);
    const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || '-';
    const body = JSON.parse(text);
    const out = await handle(body, req.headers.get('x-varis') ?? '', { sql, send, now: () => new Date(), ip });
    // Brevo anahtarı 90 gün kullanılmazsa kapanıyor: saatlik görev günde bir kez yoklar ve sonucu yazar
    const key = Deno.env.get('BREVO_KEY')?.trim();
    if (body.a === 'tik' && key && new Date().getUTCHours() === 6) {
      const ok = !!(await findSender(key).catch(() => undefined));
      await sql`insert into varis_events (k, ok) values ('saglik:brevo', ${ok})`;
    }
    return json(out);
  } catch (e) {
    if (e instanceof Fail) return json({ error: e.code }, e.status);
    console.error(e instanceof Error ? e.message : 'hata'); // içerik asla yazılmaz
    return json({ error: 'sunucu' }, 500);
  }
});
