// Deneme sunucusu: gerçek core.ts + yerel veritabanı + sahte posta kutusu + ileri sarılan saat
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import postgres from 'postgres'; import { handle, Fail } from '/home/claude/varis/supabase/functions/varis/core.ts';
const sql = postgres('postgres://postgres@127.0.0.1:5544/postgres', { onnotice(){} }); let shift = 0; const box = [];
const d = { sql, send: async (m) => (box.push(m), true), now: () => new Date(Date.now() + shift), ip: '1' }; const cron = (await sql`select v from varis_config where k='cron'`)[0].v;
const H = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' }, MIME = { '.html': 'text/html', '.js': 'text/javascript', '.ttf': 'font/ttf', '.ico': 'image/x-icon' };
http.createServer(async (q, r) => {
  const u = new URL(q.url, 'http://x'); let b = ''; for await (const c of q) b += c;
  if (q.method === 'OPTIONS') return r.writeHead(204, H).end();
  if (u.pathname === '/box') return r.writeHead(200, H).end(JSON.stringify(box));
  if (u.pathname === '/ileri') { for (let i = 0; i < +u.searchParams.get('s'); i++) { shift += 36e5; await handle({ a: 'tik', k: cron }, '', d); } return r.writeHead(200, H).end('ok'); }
  if (u.pathname === '/api') { try { const o = await handle(JSON.parse(b), q.headers['x-varis'] ?? '', d); return r.writeHead(200, { ...H, 'content-type': 'application/json' }).end(JSON.stringify(o)); } catch (e) { if (!(e instanceof Fail)) console.error(e); return r.writeHead(e.status ?? 500, H).end(JSON.stringify({ error: e.code ?? 'sunucu' })); } }
  if (u.pathname === '/varis.html') return r.writeHead(200, { 'content-type': 'text/html' }).end(fs.readFileSync('/home/claude/varis/docs/varis.html', 'utf8').replaceAll('https://hpmyvxntziwwdbnlthgk.supabase.co/functions/v1/varis', 'http://localhost:8790/api').replace('connect-src https://hpmyvxntziwwdbnlthgk.supabase.co', 'connect-src http://localhost:8790'));
  let f = path.join('/home/claude/varis/dist', decodeURIComponent(u.pathname)); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = '/home/claude/varis/dist/index.html';
  r.writeHead(200, { 'content-type': MIME[path.extname(f)] ?? 'application/octet-stream' }).end(fs.readFileSync(f));
}).listen(8790);
