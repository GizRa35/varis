// App Store mağaza bilgilerini doldurur (App Store Connect API ile).
// Kaynak: store/appstore-tr.json (+ store/appstore-en.json → İngilizce). Her adım ayrı denenir; sonunda özet yazılır.
// Gizlilik etiketleri (App Privacy) Apple API'sinde olmadığı için elle doldurulur.
import crypto from 'node:crypto';
import fs from 'node:fs';

const KEY_ID = process.env.EXPO_ASC_KEY_ID;
const ISSUER = process.env.EXPO_ASC_ISSUER_ID;
const APP_ID = process.env.ASC_APP_ID || fs.readFileSync('store/asc-app-id.txt', 'utf8').trim();
if (!APP_ID) throw new Error('store/asc-app-id.txt dosyasına App Store Connect uygulama numarası (Apple ID) yazılmalı.');
const M = JSON.parse(fs.readFileSync('store/appstore-tr.json', 'utf8'));
const LOCALES = [M, ...(fs.existsSync('store/appstore-en.json') ? [JSON.parse(fs.readFileSync('store/appstore-en.json', 'utf8'))] : [])];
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

// Sürüm ve uygulama bilgisi kayıtları
const versions = await api('GET', `/apps/${APP_ID}/appStoreVersions?filter[platform]=IOS&limit=10`);
const version = versions.data.find((v) => ['PREPARE_FOR_SUBMISSION', 'DEVELOPER_REJECTED', 'REJECTED', 'METADATA_REJECTED'].includes(v.attributes.appStoreState || v.attributes.appVersionState)) || versions.data[0];
const infos = await api('GET', `/apps/${APP_ID}/appInfos`);
const info = infos.data.find((i) => !['READY_FOR_DISTRIBUTION', 'READY_FOR_SALE'].includes(i.attributes.appStoreState || i.attributes.state)) || infos.data[0];
console.log('Sürüm:', version.attributes.versionString, version.attributes.appStoreState || version.attributes.appVersionState);

for (const M of LOCALES) {
await step(`${M.locale} · Ad, alt başlık, gizlilik adresi`, async () => {
  const locs = await api('GET', `/appInfos/${info.id}/appInfoLocalizations`);
  const l = locs.data.find((x) => x.attributes.locale.toLowerCase().startsWith(M.locale.toLowerCase()));
  const attributes = { name: M.name, subtitle: M.subtitle, privacyPolicyUrl: M.privacyPolicyUrl };
  if (l) await api('PATCH', `/appInfoLocalizations/${l.id}`, { data: { type: 'appInfoLocalizations', id: l.id, attributes } });
  else await api('POST', '/appInfoLocalizations', { data: { type: 'appInfoLocalizations', attributes: { locale: M.locale, ...attributes }, relationships: { appInfo: { data: { type: 'appInfos', id: info.id } } } } });
  return `${M.name} · ${M.subtitle}`;
});
}

await step('Kategoriler', async () => {
  await api('PATCH', `/appInfos/${info.id}`, { data: { type: 'appInfos', id: info.id, relationships: {
    primaryCategory: { data: { type: 'appCategories', id: M.primaryCategory } },
    secondaryCategory: { data: { type: 'appCategories', id: M.secondaryCategory } } } } });
  return `${M.primaryCategory} / ${M.secondaryCategory}`;
});

for (const M of LOCALES) {
await step(`${M.locale} · Açıklama, tanıtım metni, anahtar kelimeler, adresler`, async () => {
  const locs = await api('GET', `/appStoreVersions/${version.id}/appStoreVersionLocalizations`);
  const l = locs.data.find((x) => x.attributes.locale.toLowerCase().startsWith(M.locale.toLowerCase()));
  const attributes = { description: M.description, promotionalText: M.promotionalText, keywords: M.keywords, supportUrl: M.supportUrl, marketingUrl: M.marketingUrl };
  if (l) await api('PATCH', `/appStoreVersionLocalizations/${l.id}`, { data: { type: 'appStoreVersionLocalizations', id: l.id, attributes } });
  else await api('POST', '/appStoreVersionLocalizations', { data: { type: 'appStoreVersionLocalizations', attributes: { locale: M.locale, ...attributes }, relationships: { appStoreVersion: { data: { type: 'appStoreVersions', id: version.id } } } } });
  return `açıklama ${M.description.length} karakter, anahtar kelime ${M.keywords.length}/100`;
});
}

await step('Telif hakkı', async () => {
  await api('PATCH', `/appStoreVersions/${version.id}`, { data: { type: 'appStoreVersions', id: version.id, attributes: { copyright: M.copyright } } });
  return M.copyright;
});

await step('Yaş derecelendirmesi', async () => {
  const ar = await api('GET', `/appInfos/${info.id}/ageRatingDeclaration`);
  const SKIP = ['kidsAgeBand', 'ageRatingOverride', 'koreaAgeRatingOverride', 'ageRatingOverrideV2', 'koreaAgeRatingOverrideV2', 'developerAgeRatingInfoUrl', 'gracRatingClassificationNumber'];
  const attrs = {};
  for (const [k, v] of Object.entries(ar.data.attributes || {})) {
    if (SKIP.includes(k) || v === null) continue;
    if (typeof v === 'boolean') attrs[k] = false;
    else if (typeof v === 'string') attrs[k] = 'NONE';
  }
  console.log('Yaş alanları:', JSON.stringify(ar.data.attributes));
  // Yeni uygulamada alanlar boş gelir: Apple'ın istediği her alanı "yok" (NONE / false) olarak doldur
  for (let i = 0; i < 40; i++) {
    try {
      await api('PATCH', `/ageRatingDeclarations/${ar.data.id}`, { data: { type: 'ageRatingDeclarations', id: ar.data.id, attributes: attrs } });
      break;
    } catch (e) {
      const m = e.message.match(/'\/data\/attributes\/(\w+)'|"pointer" : "\/data\/attributes\/(\w+)"/);
      const k = m && (m[1] || m[2]);
      if (!k || i === 39) throw e;
      if (/REQUIRED/.test(e.message) && !(k in attrs)) attrs[k] = 'NONE';
      else if (attrs[k] === 'NONE') attrs[k] = false;
      else delete attrs[k];
    }
  }
  return 'şiddet/yetişkin içerik yok · reklam: yok';
});

await step('Fiyat: Ücretsiz', async () => {
  const pts = await api('GET', `/apps/${APP_ID}/appPricePoints?filter[territory]=USA&limit=200`);
  const free = pts.data.find((p) => Number(p.attributes.customerPrice) === 0);
  if (!free) throw new Error('Ücretsiz fiyat noktası bulunamadı');
  await api('POST', '/appPriceSchedules', {
    data: { type: 'appPriceSchedules', relationships: {
      app: { data: { type: 'apps', id: APP_ID } },
      baseTerritory: { data: { type: 'territories', id: 'USA' } },
      manualPrices: { data: [{ type: 'appPrices', id: '${free}' }] } } },
    included: [{ type: 'appPrices', id: '${free}', attributes: { startDate: null },
      relationships: { appPricePoint: { data: { type: 'appPricePoints', id: free.id } } } }],
  });
  return '0 ₺';
});

await step('Satış ülkeleri', async () => {
  if (!M.territories || !M.territories.length) return 'varsayılan (tüm ülkeler) — değiştirilmedi';
  const all = [];
  let next = '/territories?limit=200';
  while (next) { const r = await api('GET', next); all.push(...r.data.map((t) => t.id)); next = r.links?.next ? r.links.next.replace('https://api.appstoreconnect.apple.com/v1', '') : null; }
  const included = all.map((t, i) => ({ type: 'territoryAvailabilities', id: `\${t${i}}`, attributes: { available: M.territories.includes(t), releaseDate: null, preOrderEnabled: false },
    relationships: { territory: { data: { type: 'territories', id: t } } } }));
  await api('POST', '/v2/appAvailabilities', {
    data: { type: 'appAvailabilities', attributes: { availableInNewTerritories: false }, relationships: {
      app: { data: { type: 'apps', id: APP_ID } },
      territoryAvailabilities: { data: included.map((x) => ({ type: x.type, id: x.id })) } } },
    included: [...included, ...all.map((t) => ({ type: 'territories', id: t }))],
  });
  return `${M.territories.join(', ')} (toplam ${all.length} ülkeden)`;
});

await step('İnceleme ekibi bilgileri', async () => {
  if (!M.review.contactPhone) throw new Error('Telefon numarası eksik — store/appstore-tr.json içine review.contactPhone eklenmeli (ör. +90 5xx xxx xx xx)');
  const attributes = { ...M.review };
  let existing = null;
  try { existing = (await api('GET', `/appStoreVersions/${version.id}/appStoreReviewDetail`)).data; } catch {}
  if (existing) await api('PATCH', `/appStoreReviewDetails/${existing.id}`, { data: { type: 'appStoreReviewDetails', id: existing.id, attributes } });
  else await api('POST', '/appStoreReviewDetails', { data: { type: 'appStoreReviewDetails', attributes, relationships: { appStoreVersion: { data: { type: 'appStoreVersions', id: version.id } } } } });
  return 'ad, telefon, e-posta, notlar';
});

console.log('\n===== ÖZET =====');
for (const r of results) console.log(r);
if (results.some((r) => r.startsWith('❌'))) process.exitCode = 1;
