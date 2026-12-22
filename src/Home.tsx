import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { confirmCode, errText, requestCode, sync } from './api';
import { DAY_OPTIONS, FREE, GRACE_H } from './config';
import { fmtDate, L } from './i18n';
import { Icon } from './icons';
import { askNotify } from './notify';
import { okEmail } from './People';
import { maybeAskReview } from './review';
import { Seal } from './Seal';
import { change, useStore } from './store';
import { C } from './theme';
import { Btn, Card, cheer, Chip, Field, Page, T, tap } from './ui';

export function HomeTab({ premium, onPro, go, syncErr }: { premium: boolean; onPro: () => void; go: (t: 'vault' | 'people') => void; syncErr: string }) {
  const s = useStore((x) => x);
  const [mail, setMail] = useState(false);
  const [time, setTime] = useState(false);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const live = !!(s.remote && s.email && s.items.length && s.contacts.length && s.remote.state !== 'paused' && !s.paused);
  const ready = s.items.length && s.contacts.length && s.email;
  const left = s.remote ? Math.max(0, Math.ceil((s.remote.deadline - Date.now()) / 864e5)) : s.days;
  const missing = s.contacts.filter((c) => !c.shared);
  const steps: [boolean, string, string, () => void][] = [
    [!!s.items.length, L('İlk kaydını ekle', 'Add your first record'), L('Bir şifre, hesap ya da not', 'A password, an account or a letter'), () => go('vault')],
    [!!s.contacts.length, L('Güvendiğin kişiyi seç', 'Choose someone you trust'), L('Kayıtların ona iletilecek', 'Your records will go to them'), () => go('people')],
    [!!s.email, L('E-postanı doğrula', 'Verify your email'), L('Teslimden önce seni buradan uyarırız', 'We warn you here before any delivery'), () => setMail(true)],
  ];
  const next = steps.findIndex((x) => !x[0]);
  const here = async () => { setBusy(true); try { await sync(); cheer(); setDone(true); setTimeout(() => setDone(false), 2500); } catch {} setBusy(false); };
  return (
    <>
      <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 40, gap: 20, maxWidth: 560, width: '100%', alignSelf: 'center' }}>
        <View style={{ alignItems: 'center', gap: 14, paddingTop: 10 }}>
          {live ? <Seal size={232} progress={left / s.days} big={String(left)} small={L('gün kaldı', left === 1 ? 'day left' : 'days left')} /> : <Seal size={170} muted />}
          <T kind="hand" style={{ textAlign: 'center' }}>{live ? L('Kasan mühürlü', 'Your vault is sealed') : s.paused && ready ? L('Teslim duraklatıldı', 'Delivery is paused') : ready ? L('Mühürleniyor', 'Sealing') : L('Kasan henüz çalışmıyor', 'Your vault isn’t active yet')}</T>
          {live ? <T style={{ textAlign: 'center' }}>{L(`${fmtDate(s.remote!.deadline)} gününe kadar girmezsen son bir uyarı alırsın. ${GRACE_H} saat sonra kayıtların iletilir.`, `If you don’t open the app by ${fmtDate(s.remote!.deadline)}, you get a final warning. ${GRACE_H} hours later your records are delivered.`)}</T>
            : !ready ? <T style={{ textAlign: 'center' }}>{L('Şu üç adım tamamlanınca süre işlemeye başlar.', 'The timer starts once these three steps are done.')}</T> : null}
          {ready && syncErr ? <T style={{ textAlign: 'center', color: C.danger }}>{syncErr}</T> : null}
          {live && !syncErr ? <Btn busy={busy} icon={done ? 'check' : undefined} style={{ alignSelf: 'stretch' }} label={done ? L('Süre başa alındı', 'Timer restarted') : L('Buradayım', 'I’m here')} onPress={here} /> : null}
          {ready && (syncErr || !live) && !s.paused ? <Btn busy={busy} kind="light" label={L('Yeniden dene', 'Try again')} style={{ alignSelf: 'stretch' }} onPress={here} /> : null}
          {s.paused && ready ? <Btn label={L('Yeniden başlat', 'Start again')} style={{ alignSelf: 'stretch' }} onPress={() => change({ paused: false })} /> : null}
        </View>
        {!ready && steps.map(([ok, a, b, fn], i) => (
          <Pressable key={a} disabled={ok} onPress={() => { tap(); fn(); }} accessibilityRole="button" accessibilityState={{ disabled: ok, checked: ok }} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: i === next ? '#fff' : 'transparent', borderWidth: 1.5, borderColor: i === next ? '#fff' : C.line, borderRadius: 16, padding: 16, minHeight: 74 }}>
            <View style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: ok ? C.ok : i === next ? C.wax : 'transparent', borderWidth: ok || i === next ? 0 : 1.5, borderColor: C.ink2 }}>{ok ? <Icon name="check" size={18} color="#fff" stroke={3} /> : <T kind="bold" style={{ color: i === next ? '#fff' : C.ink2 }}>{i + 1}</T>}</View>
            <View style={{ flex: 1 }}><T kind="bold">{a}</T><T kind="small">{b}</T></View>
            {!ok && <Icon name="chev" size={18} color={C.ink2} />}
          </Pressable>
        ))}
        {missing.length > 0 && ready ? (
          <Pressable onPress={() => { tap(); go('people'); }} accessibilityRole="button" style={{ backgroundColor: C.envelope, borderRadius: 16, padding: 16, gap: 4 }}>
            <T kind="bold">{L(`${missing.map((c) => c.name).join(', ')} anahtarını almadı`, `${missing.map((c) => c.name).join(', ')} ${missing.length > 1 ? 'don’t' : 'doesn’t'} have the key yet`)}</T>
            <T>{L('Anahtar olmadan kayıtlar açılamaz. Bugün ver.', 'Records can’t be opened without it. Give it today.')}</T>
          </Pressable>
        ) : null}
        {ready ? (
          <Card>
            <Row label={L('Süre', 'Timer')} value={L(`${s.days} gün`, `${s.days} days`)} onPress={() => setTime(true)} />
            <Row label={L('Uyarı e-postası', 'Warning email')} value={s.email!} onPress={() => setMail(true)} />
            <Row label={L('Teslim edilecek kişiler', 'People to receive it')} value={s.contacts.map((c) => c.name).join(', ')} onPress={() => go('people')} />
          </Card>
        ) : null}
      </ScrollView>
      {mail && <EmailPage onClose={() => setMail(false)} />}
      <Page visible={time} onClose={() => setTime(false)} title={L('Süre', 'Timer')}>
        <View style={{ gap: 20 }}>
          <T>{L('Uygulamaya ne kadar girmezsen kayıtların iletilsin? Uygulamayı her açtığında süre başa döner.', 'How long without opening the app before your records are delivered? The timer restarts every time you open it.')}</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {DAY_OPTIONS.map((d) => <Chip key={d} label={L(`${d} gün`, `${d} days`)} on={s.days === d} locked={!premium && d !== FREE.days} onPress={() => (!premium && d !== FREE.days ? (setTime(false), setTimeout(onPro, 450)) : change({ days: d }))} />)}
          </View>
          <View style={{ gap: 12 }}>
            {[[L(`${s.days - Math.min(7, Math.floor(s.days / 3))}. gün`, `Day ${s.days - Math.min(7, Math.floor(s.days / 3))}`), L('İlk uyarı e-postası', 'First warning email')], [L(`${s.days - 2}. gün`, `Day ${s.days - 2}`), L('İkinci uyarı', 'Second warning')], [L(`${s.days}. gün`, `Day ${s.days}`), L('Son uyarı', 'Final warning')], [L(`${s.days + 2}. gün`, `Day ${s.days + 2}`), L('Kayıtlar güvendiğin kişilere iletilir', 'Records go to the people you trust')]].map(([a, b]) => (
              <View key={a} style={{ flexDirection: 'row', gap: 14 }}><T kind="bold" style={{ width: 84 }}>{a}</T><T style={{ flex: 1 }}>{b}</T></View>
            ))}
          </View>
          <T kind="small">{L('Son uyarı e-postası gönderilemezse teslim yapılmaz, gönderilene kadar bekler.', 'If the final warning can’t be sent, delivery waits until it is.')}</T>
        </View>
      </Page>
    </>
  );
}
const Row = ({ label, value, onPress }: { label: string; value: string; onPress: () => void }) => (
  <Pressable onPress={() => { tap(); onPress(); }} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48 }}>
    <View style={{ flex: 1 }}><T kind="small">{label}</T><T kind="bold" numberOfLines={1}>{value}</T></View><Icon name="chev" size={18} color={C.ink2} />
  </Pressable>
);
function EmailPage({ onClose }: { onClose: () => void }) {
  const cur = useStore((s) => s.email);
  const [email, setEmail] = useState(cur ?? '');
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const run = async (fn: () => Promise<void>) => { setBusy(true); setErr(''); try { await fn(); } catch (e) { setErr(errText(e)); } setBusy(false); };
  const ask = () => run(async () => { await requestCode(email.trim()); setSent(true); });
  const ok = () => run(async () => { await confirmCode(code.trim()); cheer(); await askNotify(); onClose(); maybeAskReview(); });
  return (
    <Page visible onClose={onClose} title={L('Uyarı e-postası', 'Warning email')}>
      <View style={{ gap: 18 }}>
        {!sent ? (
          <>
            <T>{L('Süren dolmadan bu adrese uyarı göndeririz. “Buradayım” dersen hiçbir şey iletilmez.', 'We send warnings here before your time runs out. If you say “I’m here”, nothing is delivered.')}</T>
            <Field label={L('E-posta adresin', 'Your email address')} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" autoFocus />
            {err ? <T style={{ color: C.danger }}>{err}</T> : null}
            {okEmail(email) && <Btn busy={busy} label={L('Doğrulama kodu gönder', 'Send a verification code')} onPress={ask} />}
          </>
        ) : (
          <>
            <T>{L(`${email.trim()} adresine 6 haneli bir kod gönderdik. Gelmediyse istenmeyen posta klasörüne bak; oradaysa “spam değil” olarak işaretle ki uyarıları kaçırma.`, `We sent a 6-digit code to ${email.trim()}. If it isn’t there, check spam and mark it “not spam” so you don’t miss a warning.`)}</T>
            <Field label={L('Kod', 'Code')} value={code} onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad" autoComplete="one-time-code" textContentType="oneTimeCode" autoFocus style={{ fontSize: 24, letterSpacing: 6 }} />
            {err ? <T style={{ color: C.danger }}>{err}</T> : null}
            {code.length === 6 && <Btn busy={busy} label={L('Doğrula', 'Verify')} onPress={ok} />}
            <Btn kind="line" label={L('Adresi değiştir ya da yeni kod iste', 'Change address or get a new code')} onPress={() => { setSent(false); setErr(''); setCode(''); }} />
          </>
        )}
      </View>
    </Page>
  );
}
