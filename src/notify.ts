import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { GRACE_H } from './config';
import { L } from './i18n';
import { getState } from './store';
const DAY = 864e5;
const on = Platform.OS !== 'web';
if (on) Notifications.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }) });
export const askNotify = async () => {
  if (!on) return false;
  const r = await Notifications.requestPermissionsAsync().catch(() => null);
  if (r?.granted) schedule();
  return !!r?.granted;
};
let chain: Promise<unknown> = Promise.resolve();
/** Süre dolmadan telefona da hatırlatma gelir; her girişte yeniden planlanır */
export function schedule() {
  if (!on) return;
  chain = chain.then(async () => {
    await Notifications.cancelAllScheduledNotificationsAsync();
    const s = getState();
    if (!s.remote || s.remote.state !== 'active' || !s.contacts.length || !s.items.length || !(await Notifications.getPermissionsAsync()).granted) return;
    if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('sure', { name: L('Süre uyarıları', 'Timer warnings'), importance: Notifications.AndroidImportance.HIGH });
    const dl = s.remote.deadline;
    const plan: [number, string][] = [
      [Math.min(7, Math.floor(s.days / 3)), ''], [2, ''], [1, ''],
      [0, L(`Süren doldu. ${GRACE_H} saat içinde girmezsen kayıtların iletilecek.`, `Your time is up. Open Vâris within ${GRACE_H} hours or your records will be delivered.`)],
    ];
    for (const [d, t] of plan) {
      const at = dl - d * DAY;
      if (at < Date.now() + 60e3) continue;
      await Notifications.scheduleNotificationAsync({
        content: { title: L('Burada mısın?', 'Are you there?'), body: t || L(`Uygulamayı açman yeterli. Kalan süre: ${d} gün.`, `Just open the app. ${d} ${d === 1 ? 'day' : 'days'} left.`) },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: 'sure' },
      });
    }
  }).catch(() => {});
}
