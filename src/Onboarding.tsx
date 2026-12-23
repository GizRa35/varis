import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Share, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { errText, restoreVault } from './api';
import { normCode, showCode } from './crypto';
import { L } from './i18n';
import { Icon } from './icons';
import { Seal } from './Seal';
import { createVault, makeCode } from './store';
import { C } from './theme';
import { Btn, Field, RoundBtn, T, tap } from './ui';

const STEPS = () => [
  ['lock', L('Kayıtlarını kasaya koy', 'Put your records in the vault'), L('Şifreler, hesaplar, belgelerin yeri, son notların.', 'Passwords, accounts, where documents are, your letters.')],
  ['people', L('Güvendiğin kişiyi seç', 'Choose someone you trust'), L('Ona yalnızca onun kullanacağı bir anahtar verirsin.', 'You give them a key that only they will use.')],
  ['clock', L('30 gün giriş yapmazsan', 'If you don’t open the app for 30 days'), L('Önce seni uyarırız. Yanıt gelmezse kayıtlar ona iletilir.', 'We warn you first. With no answer, the records go to them.')],
];
export function Onboarding({ saved, onDone }: { saved: string | null; onDone: () => void }) {
  const [step, setStep] = useState<'giris' | 'kod' | 'geri'>(saved ? 'geri' : 'giris');
  const [name, setName] = useState('');
  const [code] = useState(makeCode);
  const [kept, setKept] = useState(false);
  const [old, setOld] = useState(saved ? showCode(saved) : '');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const create = async () => { setBusy(true); await createVault(code, { name: name.trim() }); onDone(); };
  const restore = async () => {
    setBusy(true); setErr('');
    try { const c = normCode(old); const data = await restoreVault(c); await createVault(c, data); onDone(); } catch (e) { setErr(errText(e)); setBusy(false); }
  };
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'android' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets contentContainerStyle={{ padding: 24, gap: 20, flexGrow: 1, maxWidth: 520, width: '100%', alignSelf: 'center' }}>
        {step !== 'giris' && <RoundBtn icon="left" label={L('Geri', 'Back')} onPress={() => setStep('giris')} />}
        {step === 'giris' && (
          <>
            <View style={{ alignItems: 'center', marginTop: 8 }}><Seal size={150} progress={1} /></View>
            <T kind="hand" style={{ fontSize: 32, lineHeight: 39 }}>{L('Bir gün sen giremezsen, güvendiğin kişi girebilsin', 'If one day you can’t log in, someone you trust can')}</T>
            <View style={{ gap: 16 }}>
              {STEPS().map(([i, a, b]) => (
                <View key={i} style={{ flexDirection: 'row', gap: 14 }}>
                  <Icon name={i} size={26} />
                  <View style={{ flex: 1 }}><T kind="bold">{a}</T><T kind="small" style={{ fontSize: 14.5, lineHeight: 20 }}>{b}</T></View>
                </View>
              ))}
            </View>
            <View style={{ flex: 1 }} />
            <Btn label={L('Kasamı oluştur', 'Create my vault')} onPress={() => setStep('kod')} />
            <Btn kind="line" label={L('Kurtarma kodum var', 'I have a recovery code')} onPress={() => setStep('geri')} />
          </>
        )}
        {step === 'kod' && (
          <>
            <T kind="hand">{L('Kurtarma kodunu sakla', 'Keep your recovery code')}</T>
            <T>{L('Telefonun kaybolursa kasanı bu kodla geri açarsın. Kodu biz bilmiyoruz, kaybedersen yenisini veremeyiz.', 'If you lose your phone, this code opens your vault again. We don’t know it, so we can’t replace it.')}</T>
            <View style={{ backgroundColor: C.envelope, borderRadius: 16, padding: 20, gap: 14 }}>
              <T kind="bold" style={{ fontSize: 22, lineHeight: 34, letterSpacing: 1.5, textAlign: 'center' }}>{showCode(code).slice(0, 14)}{'\n'}{showCode(code).slice(15)}</T>
              <Btn kind="light" icon="share" label={L('Kaydet ya da yazdır', 'Save or print')} onPress={() => Share.share({ message: L(`Vâris kurtarma kodum: ${showCode(code)}`, `My Vâris recovery code: ${showCode(code)}`) }).catch(() => {})} />
            </View>
            <Pressable onPress={() => { tap(); setKept(!kept); }} accessibilityRole="checkbox" accessibilityState={{ checked: kept }} style={{ flexDirection: 'row', gap: 12, alignItems: 'center', minHeight: 48 }}>
              <View style={{ width: 28, height: 28, borderRadius: 8, borderWidth: 2, borderColor: C.ink, backgroundColor: kept ? C.ink : '#fff', alignItems: 'center', justifyContent: 'center' }}>{kept && <Icon name="check" size={18} color="#fff" stroke={3} />}</View>
              <T kind="bold" style={{ flex: 1 }}>{L('Kodu telefonumun dışında bir yere yazdım', 'I wrote the code down somewhere other than this phone')}</T>
            </Pressable>
            <Field label={L('Adın', 'Your name')} hint={L('Güvendiğin kişi e-postada bu adı görür.', 'The person you trust sees this name in the email.')} value={name} onChangeText={setName} maxLength={40} autoComplete="name" />
            {kept && name.trim() ? <Btn busy={busy} label={L('Kasayı aç', 'Open the vault')} onPress={create} /> : null}
          </>
        )}
        {step === 'geri' && (
          <>
            <T kind="hand">{saved ? L('Kasan bu telefonda bulundu', 'We found your vault on this phone') : L('Kasanı geri aç', 'Reopen your vault')}</T>
            <T>{saved ? L('Uygulamayı daha önce kullanmışsın. Kurtarma kodun duruyor, kasanı geri açabilirsin.', 'You’ve used the app before. Your recovery code is still here, so you can reopen your vault.') : L('24 haneli kurtarma kodunu yaz. Büyük küçük harf ve tire fark etmez.', 'Enter your 24-character recovery code. Case and dashes don’t matter.')}</T>
            <Field label={L('Kurtarma kodu', 'Recovery code')} value={old} onChangeText={setOld} autoCapitalize="characters" autoCorrect={false} multiline style={{ minHeight: 80, letterSpacing: 1 }} />
            {err ? <T style={{ color: C.danger }}>{err}</T> : null}
            {busy ? <ActivityIndicator color={C.ink} /> : normCode(old).length === 24 ? <Btn label={L('Geri aç', 'Reopen')} onPress={restore} /> : <T kind="small">{L(`${normCode(old).length}/24 hane`, `${normCode(old).length} of 24 characters`)}</T>}
          </>
        )}
      </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
