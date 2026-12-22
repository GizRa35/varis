import * as StoreReview from 'expo-store-review';
import { Platform } from 'react-native';
import { getState, setState } from './store';
/** Puan isteği: kasa ilk kez kurulup çalışmaya başladığı an, yalnızca bir kez (mağazanın kendi penceresi) */
export async function maybeAskReview(delay = 2500) {
  const s = getState();
  if (Platform.OS === 'web' || process.env.EXPO_PUBLIC_DENEME === '1' || s.askedReview || !s.remote || !s.items.length || !s.contacts.length || s.dirty) return;
  try {
    if (!(await StoreReview.hasAction())) return;
    setState({ askedReview: true });
    setTimeout(() => StoreReview.requestReview().catch(() => {}), delay);
  } catch {}
}
