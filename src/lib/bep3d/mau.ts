/** Bảng màu của bếp mẫu 3D. Mã ván theo map màu xưởng đang dùng, mã kính theo quyển mẫu VP. Ảnh vân: scripts/bep3d/van.py. */
export interface Mau { ma: string; ten: string; van?: string; hex: string; }
export type Phan = 'duoi' | 'tren' | 'da' | 'kinh';
const VAN: Mau[] = [
  { ma: '411', ten: 'Gỗ sồi sáng', van: '411', hex: '#c2a27c' }, { ma: '2605', ten: 'Gỗ mật ong', van: '2605', hex: '#c0935f' }, { ma: '388', ten: 'Gỗ nâu be', van: '388', hex: '#96784f' },
  { ma: '332', ten: 'Gỗ óc chó', van: '332', hex: '#5f3a1d' }, { ma: '2615', ten: 'Gỗ nâu xám', van: '2615', hex: '#6b5d4e' }, { ma: '407', ten: 'Gỗ nâu đen', van: '407', hex: '#2e2017' },
  { ma: '101', ten: 'Trắng kem', hex: '#fbf8f0' }, { ma: '2625', ten: 'Be', hex: '#ebdecb' }, { ma: '2628', ten: 'Xám sáng', hex: '#c9c8c4' },
  { ma: '590', ten: 'Xanh bạc hà', hex: '#a6c3ac' }, { ma: '215', ten: 'Xanh than', hex: '#1c2c3b' }, { ma: '2627', ten: 'Xám đậm', hex: '#5f5f5f' },
];
export const PHAN: { k: Phan; ten: string; loai: 'van' | 'da' | 'kinh'; mau: Mau[] }[] = [
  { k: 'duoi', ten: 'Tủ dưới', loai: 'van', mau: VAN },
  { k: 'tren', ten: 'Tủ trên', loai: 'van', mau: VAN },
  { k: 'da', ten: 'Mặt đá', loai: 'da', mau: [
    { ma: 'trang', ten: 'Trắng vân nhẹ', van: '5007', hex: '#e6e4e3' }, { ma: 'kem', ten: 'Kem', van: '2619', hex: '#ded7cb' }, { ma: 'khoi', ten: 'Trắng vân khói', van: '5001', hex: '#dcdce0' },
    { ma: 'xam', ten: 'Xám vân mây', van: '2620', hex: '#c0c3c7' }, { ma: 'den', ten: 'Đen vân trắng', van: '5009', hex: '#2b2b2c' } ] },
  { k: 'kinh', ten: 'Kính ốp', loai: 'kinh', mau: [
    { ma: '40', ten: 'Trắng xanh', hex: '#cedbde' }, { ma: '42', ten: 'Xanh cốm nhạt', hex: '#cedbbd' }, { ma: '41', ten: 'Xanh ngọc nhạt', hex: '#b6d6d6' },
    { ma: '45', ten: 'Xanh ngọc', hex: '#4d9e97' }, { ma: '61', ten: 'Đất nung', hex: '#aa5533' }, { ma: '58', ten: 'Xanh đen', hex: '#333643' } ] },
];
export type Chon = Record<Phan, string>;
export const PHOI: { ten: string; m: Chon }[] = [
  { ten: 'Sồi và kem', m: { duoi: '411', tren: '101', da: 'trang', kinh: '40' } },
  { ten: 'Óc chó ấm', m: { duoi: '332', tren: '2625', da: 'kem', kinh: '42' } },
  { ten: 'Xanh than', m: { duoi: '215', tren: '101', da: 'khoi', kinh: '40' } },
  { ten: 'Bạc hà', m: { duoi: '590', tren: '411', da: 'trang', kinh: '42' } },
  { ten: 'Xám trầm', m: { duoi: '2627', tren: '2628', da: 'den', kinh: '58' } },
];
export const nhanMa = (loai: string, m: Mau) => (loai === 'van' ? `mã ${m.ma}` : loai === 'kinh' ? `kính VP ${m.ma}` : 'vân minh hoạ');
