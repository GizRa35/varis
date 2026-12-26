# Vâris: Şifre Kasası ve Miras

Dijital miras kasası (Expo / React Native, Türkçe + İngilizce). Belirlenen süre giriş yapılmazsa kayıtlar güvenilen kişilere şifreli iletilir.

- **Şifreleme:** `src/crypto.ts`, AES-256-GCM, telefonun kendi kütüphanesi. Sunucu içeriği okuyamaz.
- **Kurtarma kodu (24 hane):** hem hesap kimliği hem kasa anahtarı ondan türetilir. Üyelik yok.
- **Kişi anahtarı (20 hane):** her kişinin paketi ayrı anahtarla şifrelenir. Teslim sayfası tarayıcıda çözer (`docs/varis.html`, foodlens-legal'de yayında).
- **Sunucu:** pazar-fiyati Supabase projesi, `varis` fonksiyonu + `varis_*` tabloları (`supabase/`). `varis-saatlik` görevi her saat çalışır.
- **Akış:** uyarı (7 gün kala), uyarı (2 gün kala), son uyarı, 48 saat sonra teslim. Son uyarı gönderilemezse teslim yapılmaz. Açılmayan teslim 3 ve 10. gün hatırlatılır, 180 gün sonra silinir.
- **E-posta:** Brevo ücretsiz plan. Gizli değer: `BREVO_KEY` (gönderen adres Brevo hesabından bulunur).
- **Premium:** `varis_aylik`, `varis_yillik`, `varis_omur`. Ücretsiz: 5 kayıt, 1 kişi, 30 gün. Reklam yok.
- **Testler:** `test/sunucu.mjs` (aylarca süreyi ileri sarar), `test/uctan-uca.mjs` (tarayıcıda bütün akış).
- **Gmail yolu:** `gmail/Kod.gs` geliştiricinin Gmail hesabında Apps Script olarak çalışır; adresi `varis_config.gmail_url`. Olmazsa Brevo devreye girer.
