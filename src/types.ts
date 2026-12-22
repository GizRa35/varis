export type Kind = 'sifre' | 'banka' | 'yer' | 'not';
export type Item = { id: string; kind: Kind; title: string; fields: Record<string, string>; to: string[] | null }; // to: null = herkes
export type Contact = { id: string; name: string; email: string; code: string; shared: boolean };
export type Remote = { state: 'active' | 'paused' | 'released'; deadline: number; opened: string[] } | null;
export type State = {
  name: string; email: string | null; days: number; paused: boolean; items: Item[]; contacts: Contact[];
  remote: Remote; dirty: boolean; lastSync: number; askedReview: boolean; purchasedCache: boolean; lock: boolean;
};
