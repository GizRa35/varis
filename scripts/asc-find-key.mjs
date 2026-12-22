// GitHub'daki ASC_API_KEY_P8 hangi Apple anahtarına aitse onu bulur (Key ID'ler denenir).
// Bulunan Key ID'yi sonraki adımlara (GITHUB_ENV) ve eas.json'a yazar.
import crypto from 'node:crypto';
import fs from 'node:fs';

const ISSUER = process.env.EXPO_ASC_ISSUER_ID;
const CANDIDATES = ['2GCCJ835SU', '8UY26BFXL6', 'YYYYFBX2S2', 'FJXS896375', '5LKM8FS7HT', 'ZQHL5C94TA', '2XZ3DZLZPN', 'Y76PJJ9ZSD'];
const raw = fs.readFileSync(process.env.EXPO_ASC_API_KEY_PATH, 'utf8');
const body = raw.replace(/-----[^-]*-----/g, '').replace(/\\n/g, '').replace(/[^A-Za-z0-9+/=]/g, '');
const p8 = `-----BEGIN PRIVATE KEY-----\n${body.match(/.{1,64}/g).join('\n')}\n-----END PRIVATE KEY-----\n`;
const b64u = (b) => Buffer.from(b).toString('base64url');
const token = (kid) => {
  const now = Math.floor(Date.now() / 1000);
  const h = b64u(JSON.stringify({ alg: 'ES256', kid, typ: 'JWT' }));
  const c = b64u(JSON.stringify({ iss: ISSUER, iat: now, exp: now + 600, aud: 'appstoreconnect-v1' }));
  return `${h}.${c}.${b64u(crypto.sign('sha256', Buffer.from(`${h}.${c}`), { key: p8, dsaEncoding: 'ieee-p1363' }))}`;
};
let found = null;
for (const kid of CANDIDATES) {
  const r = await fetch('https://api.appstoreconnect.apple.com/v1/apps?limit=1', { headers: { Authorization: `Bearer ${token(kid)}` } });
  console.log(`Key ID ${kid}: ${r.status}`);
  if (r.status === 200) { found = kid; break; }
}
if (!found) throw new Error("GitHub'daki ASC_API_KEY_P8 bilinen hiçbir Apple anahtarıyla eşleşmedi.");
console.log('Kullanılacak Apple anahtarı:', found);
if (process.env.GITHUB_ENV) fs.appendFileSync(process.env.GITHUB_ENV, `EXPO_ASC_KEY_ID=${found}\n`);
const e = JSON.parse(fs.readFileSync('eas.json', 'utf8'));
e.submit.production.ios.ascApiKeyId = found;
fs.writeFileSync('eas.json', JSON.stringify(e, null, 2));
