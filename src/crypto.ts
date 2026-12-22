import * as Crypto from 'expo-crypto';
/**
 * Şifreleme: AES-256-GCM, telefonun kendi kütüphanesiyle (iPhone: CryptoKit, Android: javax.crypto).
 * Kodlar rastgele üretilir (20 hane = 100 bit, 24 hane = 120 bit), bu yüzden anahtar SHA-256 ile doğrudan türetilir.
 */
const ALPH = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; // I, L, O, U yok: elle yazarken karışmasın
export const newCode = (len: number) => [...Crypto.getRandomBytes(len)].map((b) => ALPH[b & 31]).join('');
export const normCode = (s: string) => s.replace(/[İı]/g, 'I').toUpperCase().replace(/O/g, '0').replace(/[IL]/g, '1').replace(/[^0-9A-Z]/g, '');
export const showCode = (c: string) => c.replace(/(.{4})(?=.)/g, '$1-');
export const uuid = () => Crypto.randomUUID();
export const derive = (label: 'kimlik' | 'kasa' | 'paket', code: string) => Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `varis|${label}|${code}`);

export async function seal(keyHex: string, data: unknown): Promise<string> {
  const json = JSON.stringify(data);
  const bytes = new TextEncoder().encode(json);
  const padded = new Uint8Array(Math.ceil((bytes.length + 1) / 1024) * 1024).fill(32); // uzunluk içeriği ele vermesin
  padded.set(bytes);
  const key = await Crypto.AESEncryptionKey.import(keyHex, 'hex');
  return (await (await Crypto.aesEncryptAsync(padded, key)).combined('base64')) as string;
}
export async function open<T>(keyHex: string, box: string): Promise<T> {
  const key = await Crypto.AESEncryptionKey.import(keyHex, 'hex');
  const out = (await Crypto.aesDecryptAsync(Crypto.AESSealedData.fromCombined(box), key)) as Uint8Array;
  return JSON.parse(new TextDecoder().decode(out)) as T;
}
