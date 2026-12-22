import * as SecureStore from 'expo-secure-store';
const K = 'varis.kurtarma';
export const readCode = () => SecureStore.getItemAsync(K);
export const writeCode = (c: string) => SecureStore.setItemAsync(K, c, { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY });
export const dropCode = () => SecureStore.deleteItemAsync(K);
