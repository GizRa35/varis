// İkon ve mağaza görselleri: node scripts/gorseller.mjs <ekran klasörü tr> <ekran klasörü en>  (playwright-core + Chrome gerekir)
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const { chromium } = createRequire('/home/claude/vtest/')('playwright-core');
const src = fs.readFileSync('src/Seal.tsx', 'utf8'), WAX = src.match(/const WAX = '([^']+)'/)[1];
const seal = (mono) => `<g>${mono ? '' : `<path d="${WAX}" fill="#9E2C20" transform="translate(0 5)"/>`}<path d="${WAX}" fill="${mono ? '#fff' : '#C8402F'}"/>${mono ? '' : '<circle cx="101" cy="101" r="57" fill="#B73828"/><circle cx="101" cy="101" r="57" stroke="#DB5A48" stroke-width="3" fill="none"/>'}<path d="M101 68a19 19 0 0 0-10 35l-6 33h32l-6-33a19 19 0 0 0-10-35z" fill="${mono ? '#000' : '#FBE3DE'}"/></g>`;
const flap = '<rect width="200" height="200" fill="#F2C85B"/><path d="M0 0L88 96Q100 108 112 96L200 0z" fill="#F8DA85"/><path d="M0 0L88 96Q100 108 112 96L200 0" fill="none" stroke="#D9A936" stroke-width="3"/>';
const svg = (inner, vb = '0 0 200 200') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="100%" height="100%">${inner}</svg>`;
const place = (s) => `translate(${100 - 100.5 * s} ${100 - 102 * s}) scale(${s})`;
const font = (n, f) => `@font-face{font-family:${n};src:url(data:font/ttf;base64,${fs.readFileSync(f).toString('base64')})}`;
const FF = font('YS', 'node_modules/@expo-google-fonts/young-serif/400Regular/YoungSerif_400Regular.ttf') + font('Fig', 'node_modules/@expo-google-fonts/figtree/700Bold/Figtree_700Bold.ttf');
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
async function shot(html, w, h, out, alpha) { const p = await b.newPage({ viewport: { width: w, height: h } }); await p.setContent(`<style>${FF}*{margin:0;box-sizing:border-box}body{width:${w}px;height:${h}px;overflow:hidden}</style>${html}`); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(150); await p.screenshot({ path: out, omitBackground: !!alpha }); await p.close(); }
await shot(svg(flap + `<g transform="${place(0.72)}">${seal()}</g>`), 1024, 1024, 'assets/icon.png');
await shot(svg(flap + `<g transform="${place(0.72)}">${seal()}</g>`), 512, 512, 'store/icon-512.png');
await shot(svg(flap), 1024, 1024, 'assets/android-icon-background.png');
await shot(svg(`<g transform="${place(0.56)}">${seal()}</g>`), 1024, 1024, 'assets/android-icon-foreground.png', true);
await shot(svg(`<mask id="m"><g transform="${place(0.56)}">${seal(true)}</g></mask><rect width="200" height="200" fill="#fff" mask="url(#m)"/>`), 1024, 1024, 'assets/android-icon-monochrome.png', true);
await shot(svg(`<g transform="${place(1)}">${seal()}</g>`), 512, 512, 'assets/splash-icon.png', true);
const S = [
  ['11-muhurlu', '#2A1B3D', '#fff', ['Sen giremezsen güvendiğin kişi girebilsin', 'When you can’t log in, someone you trust can']],
  ['06-kasa', '#F2C85B', '#2A1B3D', ['Şifreni ekle, kişini seç, gerisi hazır', 'Add a password, pick a person, done']],
  ['16-emanet', '#C8402F', '#fff', ['Ailen aradığını tek sayfada bulur', 'Your family finds it all on one page']],
  ['12-sure', '#D9CFE8', '#2A1B3D', ['Teslimden önce üç kez uyarırız', 'Three warnings before anything is sent']],
  ['07-kisi', '#2A1B3D', '#fff', ['Anahtar yalnızca sende ve onda', 'Only you and they hold the key']],
];
for (const [lang, dir, k] of [['tr', process.argv[2], 0], ['en', process.argv[3], 1]]) {
  for (const [i, [f, bg, ink, t]] of S.entries()) {
    const img = 'data:image/png;base64,' + fs.readFileSync(path.join(dir, f + '.png')).toString('base64');
    await shot(`<div style="background:${bg};width:1290px;height:2796px;padding:150px 90px 0;text-align:center"><h1 style="font:400 108px/1.17 YS;color:${ink};text-wrap:balance;height:400px;display:flex;align-items:center;justify-content:center"><span>${t[k]}</span></h1><div style="margin:80px auto 0;width:1010px;height:2300px;border-radius:92px 92px 0 0;border:16px solid ${bg === '#2A1B3D' ? '#5E5270' : '#2A1B3D'};border-bottom:0;overflow:hidden;background:#E9E4F0;padding-top:56px"><img src="${img}" style="width:100%;display:block"></div></div>`, 1290, 2796, `store/screenshots/iphone-${lang}-${i + 1}.png`);
  }
  await shot(`<div style="background:#2A1B3D;width:1024px;height:500px;display:flex;align-items:center;padding:0 64px;gap:56px"><div style="width:300px;height:300px;flex:none">${svg(`<g transform="${place(1)}">${seal()}</g>`)}</div><div style="color:#fff"><p style="font:400 76px/1.1 YS">Vâris</p><p style="font:700 34px/1.35 Fig;margin-top:18px;text-wrap:balance">${S[0][3][k]}</p></div></div>`, 1024, 500, `store/feature-${lang}.png`);
}
fs.copyFileSync(path.join(process.argv[3], '13-premium.png'), 'store/review-premium.png');
await b.close();
