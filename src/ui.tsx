import { StatusBar } from 'expo-status-bar';
import * as Haptics from 'expo-haptics';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { L } from './i18n';
import { Icon } from './icons';
import { C, F } from './theme';

export const tap = () => {
  if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
};
export const cheer = () => {
  if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
};

export function T({ children, style, kind = 'body', numberOfLines }: { children: ReactNode; style?: StyleProp<TextStyle>; kind?: 'hand' | 'body' | 'bold' | 'small' | 'h'; numberOfLines?: number }) {
  return (
    <Text style={[st[kind], style]} numberOfLines={numberOfLines} maxFontSizeMultiplier={1.4}>
      {children}
    </Text>
  );
}
export function Btn({ label, onPress, icon, kind = 'ink', style, busy }: { label: string; onPress: () => void; icon?: string; kind?: 'ink' | 'light' | 'line' | 'danger'; style?: StyleProp<ViewStyle>; busy?: boolean }) {
  const light = kind !== 'ink';
  const col = kind === 'danger' ? C.danger : light ? C.ink : '#fff';
  return (
    <Pressable
      onPress={() => {
        if (busy) return;
        tap();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityState={{ busy }}
      style={({ pressed }) => [st.btn, { backgroundColor: kind === 'ink' ? C.ink : kind === 'light' ? '#fff' : 'transparent', opacity: pressed || busy ? 0.7 : 1 }, (kind === 'line' || kind === 'danger') && { borderWidth: 1.5, borderColor: col }, style]}
    >
      {icon ? <Icon name={icon} size={20} color={col} /> : null}
      <Text style={[st.btnTxt, { color: col }]} numberOfLines={1} maxFontSizeMultiplier={1.25}>
        {label}
      </Text>
    </Pressable>
  );
}
export function RoundBtn({ icon, label, onPress, size = 44, bg = '#fff', color = C.ink, fill, style }: { icon: string; label: string; onPress: () => void; size?: number; bg?: string; color?: string; fill?: string; style?: StyleProp<ViewStyle> }) {
  return (
    <Pressable
      onPress={() => {
        tap();
        onPress();
      }}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [{ width: size, height: size, borderRadius: size / 2, backgroundColor: bg, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 }, style]}
    >
      <Icon name={icon} size={size * 0.48} color={color} fill={fill} />
    </Pressable>
  );
}
export function Chip({ label, on, onPress, locked }: { label: string; on?: boolean; onPress: () => void; locked?: boolean }) {
  return (
    <Pressable onPress={() => { tap(); onPress(); }} accessibilityRole="button" accessibilityState={{ selected: !!on }} style={[st.chip, on && { backgroundColor: C.ink, borderColor: C.ink }]}>
      <Text style={[st.chipTxt, on && { color: '#fff' }]} maxFontSizeMultiplier={1.25}>{label}</Text>
      {locked ? <Icon name="lock" size={14} color={on ? '#fff' : C.ink2} /> : null}
    </Pressable>
  );
}
/** Tam ekran sayfa (Modal). Android'de geri tuşu kapatır.
 * overFullScreen: alttaki ekran pencerede kalır, böylece CaptureHost görsel çekebilir. */
export function Page({ visible, onClose, title, children, bg = C.feltLight, right, scroll = true, footer }: { visible: boolean; onClose: () => void; title?: string; children: ReactNode; bg?: string; right?: ReactNode; scroll?: boolean; footer?: ReactNode }) {
  return (
    <Modal visible={visible} presentationStyle="overFullScreen" animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <StatusBar style="dark" />
      <GestureHandlerRootView style={{ flex: 1 }}>
        <SafeAreaProvider>
          <SafeAreaView style={{ flex: 1, backgroundColor: bg }}>
            <View style={st.head}>
              <RoundBtn icon="close" label={L('Kapat', 'Close')} onPress={onClose} size={40} />
              <Text style={st.headTxt} numberOfLines={1} maxFontSizeMultiplier={1.2} accessibilityRole="header">{title}</Text>
              <View style={{ minWidth: 40, alignItems: 'flex-end' }}>{right}</View>
            </View>
            <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
              {scroll ? <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 18, paddingBottom: 40 }}>{children}</ScrollView> : <View style={{ flex: 1 }}>{children}</View>}
              {footer}
            </KeyboardAvoidingView>
          </SafeAreaView>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    </Modal>
  );
}

export function Field({ label, hint, style, ...p }: TextInputProps & { label: string; hint?: string }) {
  return (
    <View style={{ gap: 6 }}>
      <T kind="bold" style={{ fontSize: 14.5 }}>{label}</T>
      <TextInput {...p} accessibilityLabel={label} placeholderTextColor="#756A86" maxFontSizeMultiplier={1.4} style={[{ minHeight: 50, borderRadius: 12, borderWidth: 1.5, borderColor: C.line, backgroundColor: '#fff', paddingHorizontal: 14, paddingVertical: 12, fontFamily: F.body, fontSize: 16, color: C.ink }, p.multiline && { minHeight: 120, textAlignVertical: 'top' }, style]} />
      {hint ? <T kind="small">{hint}</T> : null}
    </View>
  );
}
export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ backgroundColor: '#fff', borderRadius: 16, padding: 16, gap: 10 }, style]}>{children}</View>;
}

const st = StyleSheet.create({
  hand: { fontFamily: F.hand, fontSize: 28, lineHeight: 34, color: C.ink },
  h: { fontFamily: F.black, fontSize: 20, color: C.ink },
  bold: { fontFamily: F.bold, fontSize: 16, color: C.ink },
  body: { fontFamily: F.body, fontSize: 15.5, lineHeight: 22, color: C.ink },
  small: { fontFamily: F.body, fontSize: 13.5, lineHeight: 19, color: C.ink2 },
  btn: { minHeight: 50, borderRadius: 14, paddingHorizontal: 18, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' },
  btnTxt: { fontFamily: F.bold, fontSize: 16 },
  chip: { minHeight: 42, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, borderRadius: 12, borderWidth: 1.5, borderColor: C.line, backgroundColor: '#fff' },
  chipTxt: { fontFamily: F.bold, fontSize: 14.5, color: C.ink },
  head: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 8, gap: 10 },
  headTxt: { flex: 1, textAlign: 'center', fontFamily: F.black, fontSize: 18, color: C.ink },
});
