import { L } from './i18n';
import type { Kind } from './types';
type FieldDef = { k: string; label: string; secret?: boolean; multi?: boolean; ph?: string };
export const KINDS: { id: Kind; icon: string; name: string; sub: string; titlePh: string; fields: FieldDef[]; hint?: string }[] = [
  { id: 'sifre', icon: 'key', name: L('Şifre', 'Password'), sub: L('E-posta, telefon, hesap', 'Email, phone, account'), titlePh: L('Örn. Gmail', 'e.g. Gmail'), fields: [
    { k: 'user', label: L('Kullanıcı adı ya da e-posta', 'Username or email') }, { k: 'pass', label: L('Şifre', 'Password'), secret: true }, { k: 'note', label: L('Not', 'Note'), multi: true, ph: L('Doğrulama kodu hangi telefona geliyor?', 'Which phone gets the sign-in codes?') } ] },
  { id: 'banka', icon: 'bank', name: L('Banka hesabı', 'Bank account'), sub: L('IBAN, şube, sigorta', 'Account, branch, insurance'), titlePh: L('Örn. Maaş hesabım', 'e.g. My salary account'), hint: L('Kart şifresi ve CVV yazma. Yakınların hesabı bankaya başvurarak devralır.', 'Don’t write card PINs or CVVs. Your family claims the account through the bank.'), fields: [
    { k: 'bank', label: L('Banka ve şube', 'Bank and branch') }, { k: 'iban', label: L('IBAN ya da hesap numarası', 'IBAN or account number') }, { k: 'note', label: L('Not', 'Note'), multi: true, ph: L('Kredi, düzenli ödeme, sigorta poliçesi', 'Loans, regular payments, insurance') } ] },
  { id: 'yer', icon: 'pin', name: L('Belge ya da eşya', 'Document or item'), sub: L('Tapu, anahtar, poliçe nerede?', 'Where are the deeds and keys?'), titlePh: L('Örn. Evin tapusu', 'e.g. House deeds'), fields: [
    { k: 'where', label: L('Nerede?', 'Where is it?'), multi: true, ph: L('Yatak odası dolabı, üst raf, mavi dosya', 'Bedroom closet, top shelf, blue folder') }, { k: 'who', label: L('Kime sorulmalı?', 'Who to ask?') } ] },
  { id: 'not', icon: 'note', name: L('Son not', 'Letter'), sub: L('Söylemek istediklerin', 'What you want to say'), titlePh: L('Örn. Kızıma', 'e.g. To my daughter'), hint: L('Bu not resmi vasiyetname yerine geçmez. Miras paylaşımı için notere ya da avukata danış.', 'This letter is not a legal will. For your estate, talk to a lawyer or notary.'), fields: [{ k: 'text', label: L('Notun', 'Your letter'), multi: true }] },
];
export const kindOf = (k: Kind) => KINDS.find((x) => x.id === k)!;
