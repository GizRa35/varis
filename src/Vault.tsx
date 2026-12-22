import { useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, View } from 'react-native';
import { FREE } from './config';
import { uuid } from './crypto';
import { L } from './i18n';
import { Icon } from './icons';
import { KINDS, kindOf } from './kinds';
import { change, getState, useStore } from './store';
import { C, shadow } from './theme';
import type { Item, Kind } from './types';
import { Btn, Chip, Field, Page, RoundBtn, T, tap } from './ui';

export const confirm = (title: string, text: string, ok: string, fn: () => void) =>
  Platform.OS === 'web' ? fn() : Alert.alert(title, text, [{ text: L('Vazgeç', 'Cancel'), style: 'cancel' }, { text: ok, style: 'destructive', onPress: fn }]);
export const TabHead = ({ title, onAdd, addLabel }: { title: string; onAdd?: () => void; addLabel?: string }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 48 }}>
    <T kind="hand" style={{ fontSize: 30, lineHeight: 38 }}>{title}</T>
    {onAdd && <RoundBtn icon="plus" label={addLabel!} onPress={onAdd} bg={C.ink} color="#fff" size={48} />}
  </View>
);
export function VaultTab({ premium, onPro }: { premium: boolean; onPro: () => void }) {
  const items = useStore((s) => s.items);
  const contacts = useStore((s) => s.contacts);
  const [edit, setEdit] = useState<Item | null>(null);
  const [picking, setPicking] = useState(false);
  const add = () => (!premium && items.length >= FREE.items ? onPro() : setPicking(true));
  const start = (kind: Kind) => { setPicking(false); setTimeout(() => setEdit({ id: '', kind, title: '', fields: {}, to: null }), Platform.OS === 'ios' ? 400 : 0); };
  const who = (i: Item) => (!contacts.length ? '' : !i.to ? (contacts.length === 1 ? contacts[0].name : L('Herkes', 'Everyone')) : contacts.filter((c) => i.to!.includes(c.id)).map((c) => c.name).join(', ') || L('Kimse seçilmedi', 'No one selected'));
  const Row = ({ k }: { k: (typeof KINDS)[number] }) => (
    <Pressable onPress={() => { tap(); start(k.id); }} accessibilityRole="button" style={[{ flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: '#fff', borderRadius: 16, padding: 16, minHeight: 72 }, shadow(1)]}>
      <Icon name={k.icon} size={26} color={C.wax} />
      <View style={{ flex: 1 }}><T kind="bold">{k.name}</T><T kind="small">{k.sub}</T></View>
      <Icon name="plus" size={20} />
    </Pressable>
  );
  return (
    <>
      <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 40, gap: 18, maxWidth: 560, width: '100%', alignSelf: 'center' }}>
        <TabHead title={L('Kasam', 'My vault')} onAdd={items.length ? add : undefined} addLabel={L('Kayıt ekle', 'Add a record')} />
        {!items.length && (<><T>{L('Yakınlarının ilk gün arayacağı şeyle başla. Çoğu kişi için bu, e-posta şifresidir.', 'Start with what your family would look for first. For most people, that’s the email password.')}</T>{KINDS.map((k) => <Row key={k.id} k={k} />)}</>)}
        {KINDS.filter((k) => items.some((i) => i.kind === k.id)).map((k) => (
          <View key={k.id} style={{ gap: 8 }}>
            <T kind="bold" style={{ color: C.ink2 }}>{k.name}</T>
            <View style={{ backgroundColor: '#fff', borderRadius: 16, overflow: 'hidden' }}>
              {items.filter((i) => i.kind === k.id).map((i, n) => (
                <Pressable key={i.id} onPress={() => { tap(); setEdit(i); }} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, minHeight: 64, borderTopWidth: n ? 1 : 0, borderColor: C.bg }}>
                  <Icon name={k.icon} size={24} color={C.wax} />
                  <View style={{ flex: 1 }}><T kind="bold" numberOfLines={1}>{i.title}</T>{who(i) ? <T kind="small" numberOfLines={1}>{who(i)}</T> : null}</View>
                  <Icon name="chev" size={18} color={C.ink2} />
                </Pressable>
              ))}
            </View>
          </View>
        ))}
        {!premium && items.length > 0 && <T kind="small">{L(`Ücretsiz: ${items.length}/${FREE.items} kayıt`, `Free: ${items.length} of ${FREE.items} records`)}</T>}
      </ScrollView>
      <Page visible={picking} onClose={() => setPicking(false)} title={L('Ne ekliyorsun?', 'What are you adding?')}><View style={{ gap: 12 }}>{KINDS.map((k) => <Row key={k.id} k={k} />)}</View></Page>
      {edit && <ItemForm item={edit} onClose={() => setEdit(null)} />}
    </>
  );
}
function ItemForm({ item, onClose }: { item: Item; onClose: () => void }) {
  const [it, setIt] = useState(item);
  const contacts = useStore((s) => s.contacts);
  const k = kindOf(it.kind);
  const [show, setShow] = useState(!item.id);
  const save = () => {
    const t = { ...it, title: it.title.trim() || k.name, id: it.id || uuid() };
    const list = getState().items;
    change({ items: item.id ? list.map((x) => (x.id === t.id ? t : x)) : [...list, t] });
    onClose();
  };
  const toggle = (id: string) => {
    const cur = it.to ?? contacts.map((c) => c.id);
    const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
    setIt({ ...it, to: contacts.every((c) => next.includes(c.id)) ? null : next });
  };
  const filled = it.title.trim() || Object.values(it.fields).some((v) => v.trim());
  const ask = () => (JSON.stringify(it) === JSON.stringify(item) || !filled ? onClose() : confirm(L('Kaydetmeden çıkılsın mı?', 'Leave without saving?'), L('Yazdıkların silinir.', 'What you wrote will be lost.'), L('Kaydetmeden çık', 'Leave'), onClose));
  return (
    <Page visible onClose={ask} title={k.name} right={item.id ? <RoundBtn icon="trash" label={L('Sil', 'Delete')} bg="transparent" color={C.danger} onPress={() => confirm(L('Kayıt silinsin mi?', 'Delete this record?'), item.title, L('Sil', 'Delete'), () => { change({ items: getState().items.filter((x) => x.id !== item.id) }); onClose(); })} /> : undefined}
      footer={filled ? <View style={{ padding: 16 }}><Btn label={L('Kaydet', 'Save')} onPress={save} /></View> : undefined}>
      <View style={{ gap: 18 }}>
        <Field label={L('Başlık', 'Title')} value={it.title} onChangeText={(title) => setIt({ ...it, title })} placeholder={k.titlePh} maxLength={80} />
        {k.fields.map((f) => (
          <View key={f.k} style={{ gap: 6 }}>
            <Field label={f.label} value={it.fields[f.k] ?? ''} onChangeText={(v) => setIt({ ...it, fields: { ...it.fields, [f.k]: v } })} placeholder={f.ph} multiline={f.multi} secureTextEntry={f.secret && !show} autoCapitalize={f.multi ? 'sentences' : 'none'} autoCorrect={!!f.multi} maxLength={f.k === 'text' ? 12000 : 1000} />
            {f.secret && <Pressable onPress={() => setShow(!show)} accessibilityRole="button" hitSlop={8} style={{ alignSelf: 'flex-start', flexDirection: 'row', gap: 6, minHeight: 32, alignItems: 'center' }}><Icon name="eye" size={18} /><T kind="bold" style={{ fontSize: 14 }}>{show ? L('Gizle', 'Hide') : L('Göster', 'Show')}</T></Pressable>}
          </View>
        ))}
        {k.hint && <T kind="small">{k.hint}</T>}
        {contacts.length > 1 && (
          <View style={{ gap: 8 }}>
            <T kind="bold" style={{ fontSize: 14.5 }}>{L('Kime iletilsin?', 'Who gets this?')}</T>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{contacts.map((c) => <Chip key={c.id} label={c.name} on={!it.to || it.to.includes(c.id)} onPress={() => toggle(c.id)} />)}</View>
          </View>
        )}
      </View>
    </Page>
  );
}
