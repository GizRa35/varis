// App Store: incelemeye göndermeden önce eksikleri tamamlar (içerik hakları, yaş derecesi yeni soruları,
// Çin anakarası dağıtımı kapatma) ve Premium ürününün durumunu gösterir.
import crypto from 'node:crypto';
import fs from 'node:fs';

const KEY_ID = process.env.EXPO_ASC_KEY_ID;
const ISSUER = process.env.EXPO_ASC_ISSUER_ID;
const APP_ID = process.env.ASC_APP_ID || fs.readFileSync('store/asc-app-id.txt', 'utf8').trim();
if (!APP_ID) throw new Error('store/asc-app-id.txt dosyasına App Store Connect uygulama numarası (Apple ID) yazılmalı.');
const M = JSON.parse(fs.readFileSync('store/appstore-tr.json', 'utf8'));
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
  const url = path.startsWith('/v') ? 'https://api.appstoreconnect.apple.com' + path : 'https://api.appstoreconnect.apple.com/v1' + path;
  const r = await fetch(url, { method, headers: { Authorization: `Bearer ${token()}`, 'Content-Type': 'application/json' }, body: data ? JSON.stringify(data) : undefined });
  const t = await r.text();
  if (!r.ok) throw new Error(`${method} ${path} -> ${r.status}: ${t.slice(0, 700)}`);
  return t ? JSON.parse(t) : {};
}
const results = [];
async function step(name, fn) {
  try { const m = await fn(); results.push(`✅ ${name}${m ? ' — ' + m : ''}`); }
  catch (e) { results.push(`❌ ${name} — ${e.message}`); }
}



await step('İçerik hakları: üçüncü taraf içerik yok', async () => {
  await api('PATCH', `/apps/${APP_ID}`, { data: { type: 'apps', id: APP_ID, attributes: { contentRightsDeclaration: 'DOES_NOT_USE_THIRD_PARTY_CONTENT' } } });
});

await step('Yaş derecesi: boş kalan sorular', async () => {
  const infos = await api('GET', `/apps/${APP_ID}/appInfos`);
  const info = infos.data[0];
  const ar = await api('GET', `/appInfos/${info.id}/ageRatingDeclaration`);
  console.log('Yaş alanları:', JSON.stringify(ar.data.attributes));
  const attrs = {};
  const SKIP = ['kidsAgeBand', 'ageRatingOverride', 'koreaAgeRatingOverride', 'ageRatingOverrideV2', 'koreaAgeRatingOverrideV2', 'developerAgeRatingInfoUrl', 'gracRatingClassificationNumber', 'ageAssurance'];
  for (const [k, v] of Object.entries(ar.data.attributes || {})) {
    if (SKIP.includes(k) || v !== null) continue;
    attrs[k] = false; // yeni sorular çoğunlukla evet/hayır
  }
  for (let i = 0; i < 30; i++) {
    try {
      await api('PATCH', `/ageRatingDeclarations/${ar.data.id}`, { data: { type: 'ageRatingDeclarations', id: ar.data.id, attributes: attrs } });
      return 'dolduruldu: ' + Object.keys(attrs).join(', ');
    } catch (e) {
      const m = e.message.match(/"pointer" : "\/data\/attributes\/(\w+)"/);
      const k = m && m[1];
      if (!k) throw e;
      if (/REQUIRED/.test(e.message) && !(k in attrs)) attrs[k] = false;
      else if (attrs[k] === false) attrs[k] = 'NONE';
      else delete attrs[k];
    }
  }
});

await step('Satış ülkeleri: Çin anakarası hariç hepsi', async () => {
  let existing = null;
  try { existing = await api('GET', `/v1/apps/${APP_ID}/appAvailabilityV2`); } catch {}
  const all = await api('GET', '/territories?limit=200');
  if (!existing) {
    const terrs = all.data.map((t) => t.id);
    await api('POST', '/v2/appAvailabilities', {
      data: { type: 'appAvailabilities', attributes: { availableInNewTerritories: false },
        relationships: { app: { data: { type: 'apps', id: APP_ID } },
          territoryAvailabilities: { data: terrs.map((c) => ({ type: 'territoryAvailabilities', id: '${' + c + '}' })) } } },
      included: terrs.map((c) => ({ type: 'territoryAvailabilities', id: '${' + c + '}', attributes: { available: c !== 'CHN' },
        relationships: { territory: { data: { type: 'territories', id: c } } } })),
    });
    return `${terrs.length - 1} ülke açık, Çin kapalı`;
  }
  let next = `/v2/appAvailabilities/${existing.data.id}/territoryAvailabilities?limit=200&include=territory`;
  while (next) {
    const r = await api('GET', next.replace('https://api.appstoreconnect.apple.com', ''));
    for (const t of r.data) {
      if (t.relationships?.territory?.data?.id === 'CHN' && t.attributes.available !== false) {
        await api('PATCH', `/territoryAvailabilities/${t.id}`, { data: { type: 'territoryAvailabilities', id: t.id, attributes: { available: false } } });
        return 'Çin kapatıldı';
      }
    }
    next = r.links && r.links.next;
  }
  return 'Çin zaten kapalı';
});

await step('Premium ürününün durumu', async () => {
  const iaps = await api('GET', `/v1/apps/${APP_ID}/inAppPurchasesV2?limit=50`);
  return iaps.data.map((p) => `${p.attributes.productId}: ${p.attributes.state}`).join(', ');
});

console.log('\n===== ÖZET =====');
for (const r of results) console.log(r);
