import { Figtree_500Medium } from '@expo-google-fonts/figtree/500Medium';
import { Figtree_700Bold } from '@expo-google-fonts/figtree/700Bold';
import { Figtree_800ExtraBold } from '@expo-google-fonts/figtree/800ExtraBold';
import { YoungSerif_400Regular } from '@expo-google-fonts/young-serif/400Regular';
import { useFonts } from 'expo-font';
import * as LocalAuth from 'expo-local-authentication';
import * as ScreenCapture from 'expo-screen-capture';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { errText, sync } from './src/api';
import { HomeTab } from './src/Home';
import { L } from './src/i18n';
import { Icon } from './src/icons';
import { Onboarding } from './src/Onboarding';
import { Paywall } from './src/Paywall';
import { PeopleTab } from './src/People';
import { initPurchases, useHasPremium } from './src/premium';
import { maybeAskReview } from './src/review';
import { Seal } from './src/Seal';
import { readCode } from './src/secure';
import { SettingsTab } from './src/Settings';
import { getState, loadState, useStore } from './src/store';
import { C, F } from './src/theme';
import { Btn, T, tap } from './src/ui';
import { VaultTab } from './src/Vault';

SplashScreen.preventAutoHideAsync().catch(() => {});
type Tab = 'home' | 'vault' | 'people' | 'settings';
const TEST = process.env.EXPO_PUBLIC_DENEME === '1';

export default function App() {
  const [fonts, fontErr] = useFonts({ Figtree_500Medium, Figtree_700Bold, Figtree_800ExtraBold, YoungSerif_400Regular });
  const [phase, setPhase] = useState<'yukle' | 'yeni' | 'kasa' | 'hata'>('yukle');
  const [saved, setSaved] = useState<string | null>(null);
  const [locked, setLocked] = useState(true);
  const [cover, setCover] = useState(false);
  const [tab, setTab] = useState<Tab>('home');
  const [paywall, setPaywall] = useState(false);
  const [syncErr, setSyncErr] = useState('');
  const premium = useHasPremium();
  const dirty = useStore((s) => s.dirty);
  const sig = useStore((s) => s.items);
  const people = useStore((s) => s.contacts);
  const rest = useStore((s) => `${s.days}|${s.paused}|${s.name}|${s.email}`);
  const left = useRef(0);
  const asking = useRef(false);
  const ready = (fonts || !!fontErr) && phase !== 'yukle';

  const push = useCallback(async () => {
    try { await sync(); setSyncErr(''); maybeAskReview(); } catch (e) { setSyncErr(errText(e)); }
  }, []);
  const unlock = useCallback(async () => {
    if (asking.current) return;
    asking.current = true;
    try {
      if (getState().lock && Platform.OS !== 'web' && !TEST && (await LocalAuth.getEnrolledLevelAsync()) !== LocalAuth.SecurityLevel.NONE) {
        const r = await LocalAuth.authenticateAsync({ promptMessage: L('Kasanı aç', 'Open your vault'), cancelLabel: L('Vazgeç', 'Cancel') });
        if (!r.success) return;
      }
      setLocked(false);
      push(); // her giriş "buradayım" demektir
    } finally { asking.current = false; }
  }, [push]);
  const load = useCallback(async () => {
    try {
      const r = await loadState();
      if (r === 'kod') setSaved(await readCode());
      if (r === 'ok') { initPurchases(); setPhase('kasa'); unlock(); } else setPhase('yeni');
    } catch { setPhase('hata'); }
  }, [unlock]);
  useEffect(() => {
    load();
    if (TEST) return;
    if (Platform.OS === 'android') ScreenCapture.preventScreenCaptureAsync().catch(() => {});
    if (Platform.OS === 'ios') ScreenCapture.enableAppSwitcherProtectionAsync(0.9).catch(() => {});
  }, [load]);
  useEffect(() => { if (ready) SplashScreen.hideAsync().catch(() => {}); }, [ready]);
  useEffect(() => {
    if (phase !== 'kasa') return;
    const sub = AppState.addEventListener('change', (st) => {
      setCover(st !== 'active');
      if (st === 'background') left.current = Date.now();
      if (st === 'active' && left.current) {
        const away = Date.now() - left.current;
        left.current = 0;
        if (away > 60e3 && getState().lock) { setLocked(true); setTimeout(unlock, 300); } else if (away > 60e3) push();
      }
    });
    return () => sub.remove();
  }, [phase, unlock, push]);
  // Değişiklikler kısa bir bekleyişten sonra şifrelenip gönderilir
  useEffect(() => {
    if (phase !== 'kasa' || locked || !dirty || !getState().email) return;
    const t = setTimeout(push, 1500);
    return () => clearTimeout(t);
  }, [phase, locked, dirty, sig, people, rest, push]);

  if (!ready) return <View style={{ flex: 1, backgroundColor: C.bg }} />;
  const tabs: [Tab, string, string][] = [['home', 'seal', L('Durum', 'Status')], ['vault', 'lock', L('Kasam', 'Vault')], ['people', 'people', L('Kişiler', 'People')], ['settings', 'gear', L('Ayarlar', 'Settings')]];
  const pro = () => setPaywall(true);
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      {phase === 'hata' ? (
        <View style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 20 }}><T style={{ textAlign: 'center' }}>{L('Kasa okunamadı. Telefonun kilidini açıp yeniden dene.', 'The vault couldn’t be read. Unlock your phone and try again.')}</T><Btn label={L('Yeniden dene', 'Try again')} onPress={load} /></View>
      ) : phase === 'yeni' ? (
        <Onboarding saved={saved} onDone={() => { setLocked(false); setTab('home'); setPhase('kasa'); initPurchases(); push(); }} />
      ) : locked ? (
        <View style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center', gap: 24, padding: 24 }}><Seal size={170} /><T kind="hand">{L('Kasan kilitli', 'Your vault is locked')}</T><Btn label={L('Kilidi aç', 'Unlock')} onPress={unlock} style={{ alignSelf: 'stretch', maxWidth: 400 }} /></View>
      ) : (
        <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top', 'left', 'right']}>
          <View style={{ flex: 1 }}>
            {tab === 'home' && <HomeTab premium={premium} onPro={pro} go={setTab} syncErr={syncErr} />}
            {tab === 'vault' && <VaultTab premium={premium} onPro={pro} />}
            {tab === 'people' && <PeopleTab premium={premium} onPro={pro} />}
            {tab === 'settings' && <SettingsTab premium={premium} onPro={pro} onWiped={() => { setSaved(null); setPhase('yeni'); }} />}
          </View>
          <SafeAreaView edges={['bottom']} style={{ backgroundColor: '#fff' }}>
            <View style={{ flexDirection: 'row', maxWidth: 560, width: '100%', alignSelf: 'center' }} accessibilityRole="tablist">
              {tabs.map(([k, icon, label]) => (
                <Pressable key={k} onPress={() => { tap(); setTab(k); }} accessibilityRole="tab" accessibilityLabel={label} accessibilityState={{ selected: tab === k }} style={{ flex: 1, alignItems: 'center', paddingVertical: 8, gap: 3, minHeight: 58 }}>
                  <Icon name={icon} size={24} color={tab === k ? C.wax : C.ink2} stroke={tab === k ? 2.4 : 2} />
                  <T kind="small" numberOfLines={1} style={{ fontSize: 12, lineHeight: 16, color: tab === k ? C.waxInk : C.ink2, fontFamily: tab === k ? F.black : F.body }}>{label}</T>
                </Pressable>
              ))}
            </View>
          </SafeAreaView>
        </SafeAreaView>
      )}
      <Paywall visible={paywall} onClose={() => setPaywall(false)} />
      {cover && phase === 'kasa' && Platform.OS !== 'web' ? <View style={[StyleSheet.absoluteFill, { backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }]}><Seal size={170} /></View> : null}
    </SafeAreaProvider>
  );
}
