import type { DialogueLine } from '../../core/types';

/** Lời thoại viết theo người nói: mocLao('…'), me('…') là lời của người chơi. */
export const me = (text: string): DialogueLine => ({ speaker: 'me', text });
export const mocLao = (text: string): DialogueLine => ({ speaker: 'moc_lao', text });
export const toLinh = (text: string): DialogueLine => ({ speaker: 'to_linh', text });
export const daiNguu = (text: string): DialogueLine => ({ speaker: 'dai_nguu', text });
export const trucOng = (text: string): DialogueLine => ({ speaker: 'truc_ong', text });
export const langVan = (text: string): DialogueLine => ({ speaker: 'lang_van', text });
export const suTon = (text: string): DialogueLine => ({ speaker: 'su_ton', text });
export const lamTich = (text: string): DialogueLine => ({ speaker: 'lam_tich', text });
export const hoaLao = (text: string): DialogueLine => ({ speaker: 'hoa_lao', text });
export const toMoc = (text: string): DialogueLine => ({ speaker: 'to_moc', text });
export const haiBa = (text: string): DialogueLine => ({ speaker: 'hai_ba', text });
export const loTam = (text: string): DialogueLine => ({ speaker: 'lo_tam', text });
export const caLoc = (text: string): DialogueLine => ({ speaker: 'ca_loc', text });
export const thamSuong = (text: string): DialogueLine => ({ speaker: 'tham_suong', text });
export const giuDen = (text: string): DialogueLine => ({ speaker: 'giu_den', text });
export const thanhChu = (text: string): DialogueLine => ({ speaker: 'thanh_chu', text });
