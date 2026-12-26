// Vâris postacısı: sunucudan tek kullanımlık numarayla iletiyi alır, bu Gmail hesabından gönderir.
const SUNUCU = 'https://hpmyvxntziwwdbnlthgk.supabase.co/functions/v1/varis';
const ANAHTAR = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhwbXl2eG50eml3d2Ribmx0aGdrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYxMjYxOTMsImV4cCI6MjExMTcwMjE5M30.b6WmPUsWc6zCAYHehRnGrkUMSAhkaHr001kJ4VB_qBU'; // herkese açık anahtar, gizli değildir
function doPost(e) {
  let c;
  try {
    const id = String(JSON.parse(e.postData.contents).id || '');
    const r = UrlFetchApp.fetch(SUNUCU, { method: 'post', contentType: 'application/json', headers: { Authorization: 'Bearer ' + ANAHTAR }, payload: JSON.stringify({ a: 'posta_al', id: id }), muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) throw new Error('ileti yok');
    const m = JSON.parse(r.getContentText()).ileti;
    MailApp.sendEmail({ to: m.to, subject: m.subject, body: m.text, htmlBody: m.html, name: 'Vâris' });
    c = { ok: true };
  } catch (x) {
    c = { ok: false, hata: String((x && x.message) || x) };
  }
  return ContentService.createTextOutput(JSON.stringify(c)).setMimeType(ContentService.MimeType.JSON);
}
// İzin vermek için bir kez çalıştırılır
function izinVer() {
  UrlFetchApp.fetch('https://www.google.com');
  Logger.log('Bugün kalan e-posta hakkı: ' + MailApp.getRemainingDailyQuota());
}
