import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { PRIVACY_URL, TERMS_URL } from './config';
import { L } from './i18n';
import { Icon } from './icons';
import { buy, getPlans, restore, type Plan } from './premium';
import { Seal } from './Seal';
import { C, F } from './theme';
import { Btn, Page, T, tap } from './ui';

const PERKS = (): [string, string, string][] => [
  ['people', L('10 kişiye kadar', 'Up to 10 people'), L('Her kaydın kime gideceğini ayrı seç', 'Choose who gets each record')],
  ['lock', L('Sınırsız kayıt', 'Unlimited records'), L('Şifre, hesap, belge yeri, son not', 'Passwords, accounts, documents, letters')],
  ['clock', L('Süreyi sen belirle', 'Set your own timer'), L('14 günden 1 yıla kadar', 'From 14 days to 1 year')],
];
function fmtMoney(amount: number, like: string) {
  const comma = /\d,\d{2}(?!\d)/.test(like);
  const n = amount.toFixed(2);
  return like.replace(/[\d.,\s]*\d/, comma ? n.replace('.', ',') : n);
}

export function Paywall({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const [plans, setPlans] = useState<Plan[] | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => {
    setPlans(null);
    getPlans().then((p) => {
      setPlans(p);
      setSel(p[0]?.sku ?? null);
    });
  }, []);
  useEffect(() => {
    if (visible) load();
  }, [visible, load]);
  const month = plans?.find((p) => p.kind === 'monthly');
  const year = plans?.find((p) => p.kind === 'yearly');
  const chosen = plans?.find((p) => p.sku === sel);
  const save = month && year && month.amount > 0 ? Math.round((1 - year.amount / (month.amount * 12)) * 100) : 0;
  const per = chosen?.kind === 'yearly' ? L('yıl', 'year') : L('ay', 'month');

  return (
    <Page visible={visible} onClose={onClose} title="Vâris Premium" scroll={false}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40, gap: 18, maxWidth: 480, width: '100%', alignSelf: 'center' }}>
        <View style={{ alignItems: 'center' }}><Seal size={120} /></View>
        <T kind="hand" style={{ textAlign: 'center' }}>{L('Kimseyi ve hiçbir şeyi dışarıda bırakma', 'Leave no one and nothing out')}</T>
        <View style={{ gap: 14 }}>
          {PERKS().map(([icon, a, b]) => (
            <View key={a} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              <Icon name={icon} size={26} />
              <View style={{ flex: 1 }}><T kind="bold">{a}</T><T kind="small">{b}</T></View>
            </View>
          ))}
        </View>
        <View style={{ gap: 10 }}>
          {plans === null ? <ActivityIndicator color={C.ink} /> : !plans.length ? (
            <View style={{ gap: 10 }}>
              <T style={{ textAlign: 'center' }}>{L('Mağazaya şu an ulaşılamıyor.', 'The store can’t be reached right now.')}</T>
              <Btn kind="light" label={L('Yeniden dene', 'Try again')} onPress={load} />
            </View>
          ) : plans.map((p) => {
            const on = p.sku === sel;
            return (
              <Pressable key={p.sku} onPress={() => { tap(); setSel(p.sku); }} accessibilityRole="radio" accessibilityState={{ selected: on }} style={[st.plan, on && { borderColor: C.ink }]}>
                <View style={[st.radio, on && { backgroundColor: C.ink }]}>{on && <Icon name="check" size={14} color="#fff" stroke={3} />}</View>
                <View style={{ flex: 1 }}>
                  <T kind="bold" style={{ fontSize: 17 }}>{p.kind === 'yearly' ? L('Yıllık', 'Yearly') : p.kind === 'lifetime' ? L('Ömür boyu', 'Lifetime') : L('Aylık', 'Monthly')}</T>
                  <T kind="small">{p.kind === 'yearly' ? L(`Ayda ${fmtMoney(p.amount / 12, p.price)}`, `${fmtMoney(p.amount / 12, p.price)} a month`) : p.kind === 'lifetime' ? L('Tek ödeme, abonelik yok', 'One payment, no subscription') : L('İstediğin zaman iptal et', 'Cancel anytime')}</T>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <T kind="bold" style={{ fontSize: 17 }}>{p.price}</T>
                  {p.kind === 'yearly' && save > 0 && <Text style={st.save}>{L(`%${save} daha ucuz`, `${save}% less`)}</Text>}
                </View>
              </Pressable>
            );
          })}
        </View>
        {chosen && (
          <View style={{ gap: 8 }}>
            <Btn busy={busy} label={chosen.trialDays ? L(`${chosen.trialDays} gün ücretsiz dene`, `Try ${chosen.trialDays} days free`) : L('Premium’a geç', 'Get Premium')} onPress={async () => { setBusy(true); const ok = await buy(chosen); setBusy(false); if (ok) onClose(); }} />
            <T kind="small" style={{ textAlign: 'center' }}>
              {chosen.kind === 'lifetime' ? L('Bir kez ödersin, yenilenmez.', 'You pay once. It never renews.') : chosen.trialDays
                ? L(`${chosen.trialDays} gün ücretsiz, sonra ${chosen.price}/${per}. Deneme bitmeden en az 24 saat önce iptal edersen ücret alınmaz.`, `${chosen.trialDays} days free, then ${chosen.price}/${per}. Cancel at least 24 hours before the trial ends and you won’t be charged.`)
                : L(`${chosen.price}/${per}. İptal etmezsen kendiliğinden yenilenir.`, `${chosen.price}/${per}. Renews automatically until cancelled.`)}
            </T>
          </View>
        )}
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 20 }}>
          {([[L('Geri yükle', 'Restore'), () => restore().then((ok) => (ok ? onClose() : Alert.alert(L('Satın alma bulunamadı', 'No purchase found'))))], [L('Koşullar', 'Terms'), () => Linking.openURL(TERMS_URL)], [L('Gizlilik', 'Privacy'), () => Linking.openURL(PRIVACY_URL)]] as [string, () => void][]).map(([a, fn]) => (
            <Pressable key={a} onPress={fn} hitSlop={10} accessibilityRole="link"><T kind="small" style={{ textDecorationLine: 'underline' }}>{a}</T></Pressable>
          ))}
        </View>
      </ScrollView>
    </Page>
  );
}
const st = StyleSheet.create({
  plan: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', borderRadius: 16, padding: 16, borderWidth: 2.5, borderColor: '#fff' },
  radio: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: C.ink, alignItems: 'center', justifyContent: 'center' },
  save: { fontFamily: F.bold, fontSize: 13, color: C.ok },
});
