// Yalnızca bilgisayardaki deneme için; uygulama web'de yayımlanmaz
const K = 'varis.kurtarma';
export const readCode = async () => localStorage.getItem(K);
export const writeCode = async (c: string) => localStorage.setItem(K, c);
export const dropCode = async () => localStorage.removeItem(K);
