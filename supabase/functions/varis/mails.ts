export const PAGE = 'https://gizra35.github.io/foodlens-legal/varis.html';
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const date = (d: Date, l: string) => d.toLocaleDateString(l === 'tr' ? 'tr-TR' : 'en-US', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Istanbul' });
function wrap(subject: string, paras: string[], btn?: [string, string], foot?: string) {
  const link = btn && `${PAGE}#${btn[1]}`;
  const html = `<div style="background:#ECE8F2;padding:28px 14px;font-family:Arial,Helvetica,sans-serif;color:#2A1B3D"><div style="max-width:500px;margin:0 auto;background:#fff;border-radius:14px;padding:28px 26px"><p style="margin:0 0 18px;font-size:20px;font-weight:bold">Vâris</p>${paras.map((p) => `<p style="font-size:16px;line-height:1.55;margin:0 0 14px">${esc(p)}</p>`).join('')}${btn ? `<p style="margin:22px 0"><a href="${link}" style="background:#2A1B3D;color:#fff;text-decoration:none;padding:14px 22px;border-radius:12px;font-size:16px;font-weight:bold;display:inline-block">${esc(btn[0])}</a></p>` : ''}${foot ? `<p style="font-size:13px;line-height:1.5;color:#655A75;margin:18px 0 0">${esc(foot)}</p>` : ''}</div></div>`;
  return { subject, html, text: [...paras, ...(btn ? [`${btn[0]}: ${link}`] : []), ...(foot ? [foot] : [])].join('\n\n') };
}
export const codeMail = (l: string, code: string) =>
  l === 'tr'
    ? wrap(`Vâris doğrulama kodun: ${code}`, [`Doğrulama kodun: ${code}`, 'Kod 30 dakika geçerli.'], undefined, 'Bu kodu sen istemediysen bu e-postayı yok sayabilirsin.')
    : wrap(`Your Vâris code: ${code}`, [`Your verification code: ${code}`, 'It is valid for 30 minutes.'], undefined, 'If you did not ask for this code, you can ignore this email.');
export const warnMail = (l: string, name: string, link: string, dl: Date) =>
  l === 'tr'
    ? wrap('Vâris: bir süredir giriş yapmadın', [`Merhaba${name ? ' ' + name : ''},`, `Vâris’e bir süredir giriş yapmadın. ${date(dl, l)} tarihine kadar giriş yapmazsan son bir uyarı daha göndereceğiz, ondan 48 saat sonra da kayıtların seçtiğin kişilere iletilecek.`, 'İyiysen uygulamayı açman ya da aşağıdaki düğmeye dokunman yeterli.'], ['Buradayım', link])
    : wrap('Vâris: you haven’t checked in for a while', [`Hi${name ? ' ' + name : ''},`, `You haven’t opened Vâris for a while. If you don’t check in by ${date(dl, l)}, we’ll send one last warning, and 48 hours after that your records go to the people you chose.`, 'If you’re fine, open the app or tap the button below.'], ['I’m here', link]);
export const finalMail = (l: string, name: string, link: string, h: number) =>
  l === 'tr'
    ? wrap(`Son uyarı: kasan ${h} saat sonra teslim edilecek`, [`Merhaba${name ? ' ' + name : ''},`, `Belirlediğin süre doldu. ${h} saat içinde giriş yapmazsan kayıtların seçtiğin kişilere iletilecek.`, 'Bunu durdurmak için uygulamayı aç ya da aşağıdaki düğmeye dokun.'], ['Buradayım, durdur', link])
    : wrap(`Final warning: your vault will be delivered in ${h} hours`, [`Hi${name ? ' ' + name : ''},`, `The time you set has run out. If you don’t check in within ${h} hours, your records go to the people you chose.`, 'To stop this, open the app or tap the button below.'], ['I’m here, stop it', link]);
export const releaseMail = (l: string, owner: string, name: string, link: string, test: boolean) => {
  const o = owner || (l === 'tr' ? 'Bir yakının' : 'Someone close to you');
  return l === 'tr'
    ? wrap(`${test ? '[DENEME] ' : ''}${o} sana bir emanet bıraktı`, [`Merhaba ${name},`, `${o}, Vâris uygulamasında seni güvendiği kişi olarak seçti. Belirlediği süre boyunca uygulamaya giriş yapmadığı için sana bıraktığı kayıtlar bu e-postayla iletiliyor.`, 'Bu, başına bir şey geldiği anlamına gelmeyebilir. Önce kendisine ulaşmayı dene.', 'Kayıtları açmak için sana daha önce verdiği 20 haneli anahtar gerekir. Kayıtlar şifrelidir; anahtarı biz bilmiyoruz.'], ['Emaneti aç', link], (test ? 'Bu, senin başlattığın bir denemedir; 24 saat sonra silinir. ' : 'Kayıtlar 180 gün saklanır. ') + 'Anahtarını yalnızca bu sayfada kullan, kimseye e-postayla gönderme.')
    : wrap(`${test ? '[TEST] ' : ''}${o} left something with you`, [`Hi ${name},`, `${o} chose you as a trusted person in the Vâris app. They haven’t opened the app for the time they set, so the records they left for you are being delivered with this email.`, 'This may not mean that something has happened. Please try to reach them first.', 'To open the records you need the 20-character key they gave you earlier. The records are encrypted, and we don’t know the key.'], ['Open the records', link], (test ? 'This is a test you started. It is deleted after 24 hours. ' : 'The records are kept for 180 days. ') + 'Use your key only on this page, and never send it to anyone by email.');
};
