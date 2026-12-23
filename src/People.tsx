import { useState } from 'react';
import { Pressable, ScrollView, Share, View } from 'react-native';
import { errText, itemsFor, sendTest } from './api';
import { FREE, MAX_CONTACTS } from './config';
import { newCode, showCode, uuid } from './crypto';
import { L } from './i18n';
import { Icon } from './icons';
import { kindOf } from './kinds';
import { change, getState, setState, useStore } from './store';
import { C } from './theme';
import type { Contact } from './types';
import { Btn, Field, Page, RoundBtn, T, tap } from './ui';
import { confirm, TabHead } from './Vault';

export const okEmail = (e: string) => /^[^\s@<>"',;:()\\]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(e.trim());
export function PeopleTab({ premium, onPro }: { premium: boolean; onPro: () => void }) {
  const contacts = useStore((s) => s.contacts);
  const items = useStore((s) => s.items);
  const remote = useStore((s) => s.remote);
  const [open, setOpen] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const add = () => (contacts.length >= (premium ? MAX_CONTACTS : FREE.contacts) ? (premium ? undefined : onPro()) : setAdding(true));
  const cur = contacts.find((c) => c.id === open);
  return (
    <>
      <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 40, gap: 16, maxWidth: 560, width: '100%', alignSelf: 'center' }}>
        <TabHead title={L('Güvendiklerim', 'People I trust')} onAdd={contacts.length && contacts.length < MAX_CONTACTS ? add : undefined} addLabel={L('Kişi ekle', 'Add a person')} />
        {!contacts.length ? (
          <View style={{ gap: 18 }}>
            <T>{L('Eşin, kardeşin, çocuğun ya da yakın bir arkadaşın. Süre dolana kadar hiçbir kaydını göremez, ona e-posta da gitmez.', 'Your partner, sibling, child or a close friend. They can’t see anything and get no email until your time runs out.')}</T>
            <Btn icon="plus" label={L('Güvendiğin kişiyi ekle', 'Add someone you trust')} onPress={add} />
          </View>
        ) : contacts.map((c) => {
          const n = itemsFor(items, c).length, seen = remote?.opened.includes(c.id);
          return (
            <Pressable key={c.id} onPress={() => { tap(); setOpen(c.id); }} accessibilityRole="button" style={{ backgroundColor: '#fff', borderRadius: 16, padding: 18, gap: 6 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}><T kind="h" style={{ flex: 1 }}>{c.name}</T><Icon name="chev" size={18} color={C.ink2} /></View>
              <T kind="small">{c.email}</T>
              <T kind="small">{L(`${n} kayıt iletilecek`, `${n} ${n === 1 ? 'record' : 'records'} to deliver`)}</T>
              {seen ? <T kind="bold" style={{ color: C.waxInk, fontSize: 14.5 }}>{L('Kayıtlarını açtı', 'Has opened your records')}</T> : !c.shared && <T kind="bold" style={{ color: C.waxInk, fontSize: 14.5 }}>{L('Anahtarını henüz vermedin', 'You haven’t given them the key yet')}</T>}
            </Pressable>
          );
        })}
      </ScrollView>
      {adding && <ContactForm onClose={(id) => { setAdding(false); if (id) setTimeout(() => setOpen(id), 450); }} />}
      {cur && <ContactPage c={cur} onClose={() => setOpen(null)} />}
    </>
  );
}
function ContactForm({ c, onClose }: { c?: Contact; onClose: (id?: string) => void }) {
  const [name, setName] = useState(c?.name ?? '');
  const [email, setEmail] = useState(c?.email ?? '');
  const ok = name.trim() && okEmail(email);
  const save = () => {
    const v = { name: name.trim(), email: email.trim().toLowerCase() };
    const id = c?.id ?? uuid();
    change({ contacts: c ? getState().contacts.map((x) => (x.id === id ? { ...x, ...v } : x)) : [...getState().contacts, { id, ...v, code: newCode(20), shared: false }] });
    onClose(id);
  };
  return (
    <Page visible onClose={() => onClose()} title={c ? L('Kişiyi düzenle', 'Edit person') : L('Güvendiğin kişi', 'Someone you trust')} footer={ok ? <View style={{ padding: 16 }}><Btn label={L('Kaydet', 'Save')} onPress={save} /></View> : undefined}>
      <View style={{ gap: 18 }}>
        <Field label={L('Adı', 'Name')} value={name} onChangeText={setName} maxLength={40} autoFocus={!c} />
        <Field label={L('E-posta adresi', 'Email address')} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} hint={L('Sık baktığı, yıllardır kullandığı adresi yaz. Kayıtlar buraya iletilir.', 'Use an address they’ve had for years and check often. Your records go here.')} />
      </View>
    </Page>
  );
}
function ContactPage({ c, onClose }: { c: Contact; onClose: () => void }) {
  const items = itemsFor(useStore((s) => s.items), c);
  const email = useStore((s) => s.email);
  const [edit, setEdit] = useState(false);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const patch = (p: Partial<Contact>) => getState().contacts.map((x) => (x.id === c.id ? { ...x, ...p } : x));
  const share = async () => {
    const r = await Share.share({ message: L(
      `${c.name}, Vâris uygulamasında seni güvendiğim kişi olarak seçtim. Anahtarın:\n\n${showCode(c.code)}\n\nBunu güvenli bir yere yaz ve kimseye verme. Günü gelirse sana e-postayla bir bağlantı gelir, bıraktıklarımı bu anahtarla açarsın.`,
      `${c.name}, I chose you as the person I trust in the Vâris app. Your key:\n\n${showCode(c.code)}\n\nWrite it down somewhere safe and don’t share it. If the day comes, you’ll get a link by email and open what I left with this key.`) }).catch(() => null);
    if (r && r.action !== Share.dismissedAction) setState({ contacts: patch({ shared: true }), dirty: true });
  };
  const test = async () => {
    setBusy(true); setMsg('');
    try { await sendTest(c); setMsg(L(`${email} adresine gönderildi. Bağlantıyı aç ve yukarıdaki anahtarı yaz.`, `Sent to ${email}. Open the link and enter the key above.`)); } catch (e) { setMsg(errText(e)); }
    setBusy(false);
  };
  if (edit) return <ContactForm c={c} onClose={() => setEdit(false)} />;
  return (
    <Page visible onClose={onClose} title={c.name} right={<RoundBtn icon="pen" label={L('Düzenle', 'Edit')} bg="transparent" onPress={() => setEdit(true)} />}>
      <View style={{ gap: 26 }}>
        <View style={{ backgroundColor: C.envelope, borderRadius: 16, padding: 20, gap: 12 }}>
          <T kind="bold">{L(`${c.name} için anahtar`, `Key for ${c.name}`)}</T>
          <T kind="bold" style={{ fontSize: 21, lineHeight: 32, letterSpacing: 1.2 }}>{showCode(c.code).slice(0, 14)}{'\n'}{showCode(c.code).slice(15)}</T>
          <T>{L('Kayıtlar yalnızca bu anahtarla açılır. Bugün ver: günü geldiğinde sen söyleyemezsin, biz de bilmiyoruz.', 'Your records open only with this key. Give it to them today: when the time comes you can’t, and we don’t know it.')}</T>
          <Btn icon="share" label={c.shared ? L('Yeniden paylaş', 'Share again') : L('Anahtarı ver', 'Give the key')} onPress={share} />
          {!c.shared && <Btn kind="light" label={L('Kâğıda yazıp verdim', 'I gave it on paper')} onPress={() => setState({ contacts: patch({ shared: true }), dirty: true })} />}
        </View>
        <View style={{ gap: 8 }}>
          <T kind="h">{L('Neyi görecek?', 'What will they see?')}</T>
          {items.length ? items.map((i) => <View key={i.id} style={{ flexDirection: 'row', gap: 10, alignItems: 'center', minHeight: 32 }}><Icon name={kindOf(i.kind).icon} size={20} color={C.wax} /><T style={{ flex: 1 }}>{i.title}</T></View>) : <T>{L('Bu kişiye ayrılmış kayıt yok. Kasam bölümünden kayıt ekle.', 'No records for this person yet. Add some in My vault.')}</T>}
        </View>
        {email && items.length ? (
          <View style={{ gap: 10 }}>
            <T kind="h">{L('Önce kendin dene', 'Try it yourself first')}</T>
            <T>{L(`${c.name} ne alacaksa aynısını kendi e-postana gönder. Ona bir şey gitmez.`, `Send yourself exactly what ${c.name} would get. Nothing goes to them.`)}</T>
            <Btn kind="line" icon="mail" busy={busy} label={L('Bana deneme gönder', 'Send me a test')} onPress={test} />
            {msg ? <T>{msg}</T> : null}
          </View>
        ) : null}
        <View style={{ gap: 10 }}>
          <Btn kind="line" label={L('Yeni anahtar üret', 'Make a new key')} onPress={() => confirm(L('Yeni anahtar üretilsin mi?', 'Make a new key?'), L('Eski anahtar artık açmaz. Yenisini kişiye vermen gerekir.', 'The old key stops working. You’ll need to give them the new one.'), L('Üret', 'Make new key'), () => change({ contacts: patch({ code: newCode(20), shared: false }) }))} />
          <Btn kind="danger" label={L('Kişiyi kaldır', 'Remove person')} onPress={() => confirm(L(`${c.name} kaldırılsın mı?`, `Remove ${c.name}?`), L('Kayıtların ona iletilmez.', 'Your records won’t be delivered to them.'), L('Kaldır', 'Remove'), () => { onClose(); const s = getState(); change({ contacts: s.contacts.filter((x) => x.id !== c.id), items: s.items.map((i) => (i.to ? { ...i, to: i.to.filter((x) => x !== c.id) } : i)) }); })} />
        </View>
      </View>
    </Page>
  );
}
