import { useState } from 'react';
import { Linking, Pressable, ScrollView, Share, Switch, View } from 'react-native';
import { deleteRemote, errText } from './api';
import { PRIVACY_URL, SUPPORT_EMAIL, TERMS_URL } from './config';
import { showCode } from './crypto';
import { L } from './i18n';
import { Icon } from './icons';
import { change, getKeys, setState, useStore, wipe } from './store';
import { C } from './theme';
import { Btn, Card, Field, Page, T, tap } from './ui';
import { confirm, TabHead } from './Vault';

export function SettingsTab({ premium, onPro, onWiped }: { premium: boolean; onPro: () => void; onWiped: () => void }) {
  const s = useStore((x) => x);
  const [page, setPage] = useState<'kod' | 'nasil' | null>(null);
  const [err, setErr] = useState('');
  const Row = ({ icon, label, onPress }: { icon: string; label: string; onPress: () => void }) => (
    <Pressable onPress={() => { tap(); onPress(); }} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 48 }}><Icon name={icon} size={22} /><T kind="bold" style={{ flex: 1 }}>{label}</T><Icon name="chev" size={18} color={C.ink2} /></Pressable>
  );
  const Sw = ({ label, sub, on, set }: { label: string; sub: string; on: boolean; set: (v: boolean) => void }) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56 }}><View style={{ flex: 1 }}><T kind="bold">{label}</T><T kind="small">{sub}</T></View><Switch value={on} onValueChange={set} accessibilityLabel={label} trackColor={{ true: C.ink, false: C.line }} thumbColor="#fff" /></View>
  );
  const erase = () => confirm(L('Kasan silinsin mi?', 'Delete your vault?'), L('Telefondaki ve sunucudaki her şey silinir. Geri getirilemez, kimseye bir şey iletilmez.', 'Everything on this phone and our server is erased. It can’t be undone, and nothing is delivered.'), L('Hepsini sil', 'Delete everything'), async () => {
    try { if (s.email || s.lastSync) await deleteRemote(); await wipe(); onWiped(); } catch (e) { setErr(errText(e)); }
  });
  return (
    <>
      <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 40, gap: 16, maxWidth: 560, width: '100%', alignSelf: 'center' }}>
        <TabHead title={L('Ayarlar', 'Settings')} />
        <Card>
          {premium ? <T kind="bold">{L('Premium açık', 'Premium is on')}</T> : <Row icon="seal" label="Vâris Premium" onPress={onPro} />}
          <Row icon="key" label={L('Kurtarma kodum', 'My recovery code')} onPress={() => setPage('kod')} />
          <Row icon="info" label={L('Nasıl korunuyor?', 'How is it protected?')} onPress={() => setPage('nasil')} />
        </Card>
        <Card>
          <Sw label={L('Açılışta kilit', 'Lock on open')} sub={L('Yüz, parmak izi ya da ekran kilidi', 'Face, fingerprint or screen lock')} on={s.lock} set={(lock) => setState({ lock })} />
          {s.email ? <Sw label={L('Teslimi duraklat', 'Pause delivery')} sub={L('Uzun yolculuk ya da hastane için', 'For a long trip or a hospital stay')} on={s.paused} set={(paused) => change({ paused })} /> : null}
          <Field label={L('Adın', 'Your name')} defaultValue={s.name} maxLength={40} onEndEditing={(e) => { const v = e.nativeEvent.text.trim(); if (v && v !== s.name) change({ name: v }); }} />
        </Card>
        <Card>
          <Row icon="mail" label={L('Bize yaz', 'Contact us')} onPress={() => Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=V%C3%A2ris`)} />
          <Row icon="lock" label={L('Gizlilik politikası', 'Privacy policy')} onPress={() => Linking.openURL(PRIVACY_URL)} />
          <Row icon="note" label={L('Kullanım koşulları', 'Terms of use')} onPress={() => Linking.openURL(TERMS_URL)} />
        </Card>
        <Btn kind="danger" label={L('Kasamı sil', 'Delete my vault')} onPress={erase} />
        {err ? <T style={{ color: C.danger }}>{err}</T> : null}
      </ScrollView>
      <Page visible={page === 'kod'} onClose={() => setPage(null)} title={L('Kurtarma kodum', 'My recovery code')}>
        <View style={{ gap: 18 }}>
          <View style={{ backgroundColor: C.envelope, borderRadius: 16, padding: 20 }}><T kind="bold" style={{ fontSize: 21, lineHeight: 34, letterSpacing: 1.3, textAlign: 'center' }}>{showCode(getKeys()?.code ?? '')}</T></View>
          <T>{s.email ? L('Yeni telefonda kasanı bu kodla geri açarsın.', 'Use this code to reopen your vault on a new phone.') : L('E-postanı doğruladığında kasan şifreli olarak yedeklenir. O zamana kadar bu kod yeni telefonda çalışmaz.', 'Your vault is backed up, encrypted, once you verify your email. Until then this code won’t work on a new phone.')}</T>
          <T>{L('Bu kodu güvendiğin kişilere verme. Onların kendi anahtarı var.', 'Don’t give this code to the people you trust. They have their own key.')}</T>
          <Btn icon="share" label={L('Kaydet ya da yazdır', 'Save or print')} onPress={() => Share.share({ message: L(`Vâris kurtarma kodum: ${showCode(getKeys()?.code ?? '')}`, `My Vâris recovery code: ${showCode(getKeys()?.code ?? '')}`) }).catch(() => {})} />
        </View>
      </Page>
      <Page visible={page === 'nasil'} onClose={() => setPage(null)} title={L('Nasıl korunuyor?', 'How is it protected?')}>
        <View style={{ gap: 18 }}>
          {[
            [L('Telefonunda şifrelenir', 'Encrypted on your phone'), L('Kayıtların AES-256 ile telefonundan çıkmadan şifrelenir. Sunucuda yalnızca şifreli hâli durur.', 'Records are encrypted with AES-256 before they leave your phone. Our server only holds the encrypted copy.')],
            [L('Anahtarı biz bilmiyoruz', 'We don’t have the key'), L('Kurtarma kodunu ve kişilerin anahtarlarını göremeyiz. Kaybolurlarsa kayıtları biz de açamayız.', 'We can’t see your recovery code or your people’s keys. If they’re lost, we can’t open the records either.')],
            [L('Neleri görüyoruz?', 'What can we see?'), L('Adını, e-posta adresini, seçtiğin kişilerin adını ve e-postasını, son giriş zamanını. Uyarı ve teslim için gerekli.', 'Your name and email, the names and emails of the people you chose, and when you last opened the app. We need these to warn and deliver.')],
            [L('Teslim nasıl olur?', 'How does delivery work?'), L('Kişiye e-postayla bir bağlantı gider. Kayıtlar onun tarayıcısında, ona verdiğin anahtarla açılır.', 'The person gets a link by email. The records open in their browser with the key you gave them.')],
            [L('Geri dönersen', 'If you come back'), L('Uygulamayı açtığında henüz açılmamış teslimler geri çekilir ve süre yeniden başlar.', 'When you open the app, deliveries that haven’t been opened are withdrawn and the timer restarts.')],
          ].map(([a, b]) => <View key={a} style={{ gap: 3 }}><T kind="h">{a}</T><T>{b}</T></View>)}
        </View>
      </Page>
    </>
  );
}
