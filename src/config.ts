import { Platform } from 'react-native';
export const SKU_MONTH = 'varis_aylik';
export const SKU_YEAR = 'varis_yillik';
export const SKU_LIFE = 'varis_omur';
export const SUB_SKUS = [SKU_MONTH, SKU_YEAR];
export const FREE = { items: 5, contacts: 1, days: 30 };
export const MAX_CONTACTS = 10;
export const DAY_OPTIONS = [14, 30, 60, 90, 180, 365];
export const GRACE_H = 48;
export const API = process.env.EXPO_PUBLIC_API || 'https://hpmyvxntziwwdbnlthgk.supabase.co/functions/v1/varis';
/** Herkese açık anahtar; tabloları okuyamaz, yalnızca fonksiyonu çağırır */
export const ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhwbXl2eG50eml3d2Ribmx0aGdrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYxMjYxOTMsImV4cCI6MjExMTcwMjE5M30.b6WmPUsWc6zCAYHehRnGrkUMSAhkaHr001kJ4VB_qBU';
export const SUPPORT_EMAIL = 'gizem_kiraz35@hotmail.com';
export const PRIVACY_URL = 'https://gizra35.github.io/foodlens-legal/varis-gizlilik.html';
export const TERMS_URL = Platform.OS === 'ios' ? 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/' : 'https://play.google.com/about/play-terms/';
