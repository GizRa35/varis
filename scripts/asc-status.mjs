// TestFlight durumunu gösterir: son yapılar, test grupları ve test kullanıcıları.
// İsteğe bağlı: ADD_EMAIL verilirse o e-postayı dahili test grubuna ekler.
import crypto from 'node:crypto';
import fs from 'node:fs';

const KEY_ID = process.env.EXPO_ASC_KEY_ID;
const ISSUER = process.env.EXPO_ASC_ISSUER_ID;
const APP_ID = process.env.ASC_APP_ID || fs.readFileSync('store/asc-app-id.txt', 'utf8').trim();
if (!APP_ID) throw new Error('store/asc-app-id.txt dosyasına App Store Connect uygulama numarası (Apple ID) yazılmalı.');
const ADD_EMAIL = (process.env.ADD_EMAIL || '').trim().toLowerCase();
const raw = fs.readFileSync(process.env.EXPO_ASC_API_KEY_PATH, 'utf8');
const body = raw.replace(/-----[^-]*-----/g, '').replace(/\\n/g, '').replace(/[^A-Za-z0-9+/=]/g, '');
const p8 = `-----BEGIN PRIVATE KEY-----\n${body.match(/.{1,64}/g).join('\n')}\n-----END PRIVATE KEY-----\n`;
const b64u = (b) => Buffer.from(b).toString('base64url');
function token() {
  const now = Math.floor(Date.now() / 1000);
  const h = b64u(JSON.stringify({ alg: 'ES256', kid: KEY_ID, typ: 'JWT' }));
  const c = b64u(JSON.stringify({ iss: ISSUER, iat: now, exp: now + 1000, aud: 'appstoreconnect-v1' }));
  const s = crypto.sign('sha256', Buffer.from(`${h}.${c}`), { key: p8, dsaEncoding: 'ieee-p1363' });
  return `${h}.${c}.${b64u(s)}`;
}
async function api(method, path, data) {
  const r = await fetch('https://api.appstoreconnect.apple.com/v1' + path, {
    method, headers: { Authorization: `Bearer ${token()}`, 'Content-Type': 'application/json' },
    body: data ? JSON.stringify(data) : undefined,
  });
  const t = await r.text();
  if (!r.ok) throw new Error(`${method} ${path} -> ${r.status}: ${t.slice(0, 500)}`);
  return t ? JSON.parse(t) : {};
}

console.log('=== Son yapılar ===');
const builds = await api('GET', `/builds?filter[app]=${APP_ID}&sort=-uploadedDate&limit=8&include=buildBetaDetail`);
for (const b of builds.data) {
  const det = (builds.included || []).find((x) => x.type === 'buildBetaDetails' && x.id === b.relationships?.buildBetaDetail?.data?.id);
  console.log(`Yapı ${b.attributes.version} | ${b.attributes.uploadedDate} | ${b.attributes.expired ? 'süresi dolmuş' : ''} | işlenme: ${b.attributes.processingState} | dahili test: ${det?.attributes?.internalBuildState || '-'} | şifreleme beyanı: ${b.attributes.usesNonExemptEncryption}`);
}
if (!builds.data.length) console.log('Henüz Apple tarafında görünen yapı yok (hâlâ işleniyor olabilir).');

console.log('\n=== App Store Connect kullanıcıları ===');
const users = await api('GET', '/users?limit=50');
for (const u of users.data) console.log(`- ${u.attributes.username} | ${u.attributes.firstName} ${u.attributes.lastName} | ${u.attributes.roles.join(', ')}`);

console.log('\n=== TestFlight grupları ===');
const groups = await api('GET', `/apps/${APP_ID}/betaGroups?limit=20`);
let internal = null;
for (const g of groups.data) {
  const testers = await api('GET', `/betaGroups/${g.id}/betaTesters?limit=100`);
  const emails = testers.data.map((t) => (t.attributes.email || '').toLowerCase());
  console.log(`Grup: ${g.attributes.name} (${g.attributes.isInternalGroup ? 'dahili' : 'harici'}) → ${emails.length ? emails.join(', ') : 'test kullanıcısı yok'}`);
  if (g.attributes.isInternalGroup && !internal) internal = { ...g, emails };
}
if (!groups.data.length) console.log('Test grubu yok.');

if (ADD_EMAIL) {
  if (!internal) throw new Error('Dahili test grubu bulunamadı.');
  if (internal.emails.includes(ADD_EMAIL)) console.log(`\n${ADD_EMAIL} zaten "${internal.attributes.name}" grubunda ✅`);
  else {
    const u = users.data.find((x) => x.attributes.username.toLowerCase() === ADD_EMAIL);
    await api('POST', '/betaTesters', { data: { type: 'betaTesters',
      attributes: { email: ADD_EMAIL, firstName: u?.attributes.firstName || 'Gizem', lastName: u?.attributes.lastName || 'Kaya' },
      relationships: { betaGroups: { data: [{ type: 'betaGroups', id: internal.id }] } } } });
    console.log(`\n${ADD_EMAIL} "${internal.attributes.name}" grubuna eklendi ✅ (TestFlight daveti e-postayla gelir)`);
  }
}
