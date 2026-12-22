import postgres from 'npm:postgres@3.4.5';
import { Fail, handle, type Mail } from './core.ts';

const sql = postgres(Deno.env.get('SUPABASE_DB_URL')!, { max: 2, prepare: false, idle_timeout: 20 });
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-varis', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };

/** Brevo ile e-posta. Gizli değerler: BREVO_KEY, BREVO_FROM */
async function send(m: Mail): Promise<boolean> {
  const key = Deno.env.get('BREVO_KEY'), from = Deno.env.get('BREVO_FROM');
  if (!key || !from) return false;
  const r = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': key, 'content-type': 'application/json' },
    body: JSON.stringify({ sender: { name: 'Vâris', email: from }, to: [{ email: m.to, ...(m.toName ? { name: m.toName } : {}) }], subject: m.subject, htmlContent: m.html, textContent: m.text }),
  });
  if (!r.ok) console.error('brevo', r.status);
  return r.ok;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
  const json = (b: unknown, status = 200) => Response.json(b, { status, headers: { ...CORS, 'Cache-Control': 'no-store' } });
  try {
    const text = await req.text();
    if (text.length > 3_500_000) return json({ error: 'boyut' }, 413);
    const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || '-';
    return json(await handle(JSON.parse(text), req.headers.get('x-varis') ?? '', { sql, send, now: () => new Date(), ip }));
  } catch (e) {
    if (e instanceof Fail) return json({ error: e.code }, e.status);
    console.error(e instanceof Error ? e.message : 'hata'); // içerik asla yazılmaz
    return json({ error: 'sunucu' }, 500);
  }
});
