/** Màu, phối sẵn, góc nhìn và câu chữ của ba phòng mẫu 3D. Mã ván theo map màu xưởng đang dùng, mã kính theo quyển mẫu VP, màu vải chỉ để minh hoạ. Ảnh vân: scripts/bep3d/van.py. */
export interface Mau { ma: string; ten: string; van?: string; hex: string; }
export type Chon = Record<string, string>;
export interface Phan { k: string; ten: string; loai: 'van' | 'da' | 'kinh' | 'vai'; mau: Mau[]; }
export interface Phong {
  duong: string; ten: string; phan: Phan[]; phoi: { ten: string; m: Chon }[]; goc: [string, string][];
  /** Ba phần dùng vẽ chấm phối sẵn, từ trên xuống. */
  cham: [string, string, string];
  anh: string; alt: string; bat: string; dang: string; mo: string; dong: string; meo: string; luuY: string; tieuDe: string;
}
const VAN: Mau[] = [
  { ma: '411', ten: 'Gỗ sồi sáng', van: '411', hex: '#c2a27c' }, { ma: '2605', ten: 'Gỗ mật ong', van: '2605', hex: '#c0935f' }, { ma: '388', ten: 'Gỗ nâu be', van: '388', hex: '#96784f' },
  { ma: '332', ten: 'Gỗ óc chó', van: '332', hex: '#5f3a1d' }, { ma: '2615', ten: 'Gỗ nâu xám', van: '2615', hex: '#6b5d4e' }, { ma: '407', ten: 'Gỗ nâu đen', van: '407', hex: '#2e2017' },
  { ma: '101', ten: 'Trắng kem', hex: '#fbf8f0' }, { ma: '2625', ten: 'Be', hex: '#ebdecb' }, { ma: '2628', ten: 'Xám sáng', hex: '#c9c8c4' },
  { ma: '590', ten: 'Xanh bạc hà', hex: '#a6c3ac' }, { ma: '215', ten: 'Xanh than', hex: '#1c2c3b' }, { ma: '2627', ten: 'Xám đậm', hex: '#5f5f5f' },
];
const VAI: Mau[] = [
  { ma: 'kem', ten: 'Kem', hex: '#e0d3c0' }, { ma: 'cat', ten: 'Nâu cát', hex: '#c2ab8c' }, { ma: 'khoi', ten: 'Xám khói', hex: '#a5a39e' },
  { ma: 'reu', ten: 'Xanh rêu', hex: '#747b62' }, { ma: 'dat', ten: 'Đất nung', hex: '#a3634a' }, { ma: 'caphe', ten: 'Nâu cà phê', hex: '#66503f' },
];
export type IdPhong = 'bep' | 'ngu' | 'khach';
export const PHONG: Record<IdPhong, Phong> = {
  bep: {
    duong: '/thu-mau-tu-bep/', ten: 'Bếp', cham: ['tren', 'da', 'duoi'], goc: [['tong', 'Toàn cảnh'], ['nau', 'Bếp nấu'], ['rua', 'Chậu rửa'], ['lanh', 'Tủ lạnh']],
    anh: '/bep3d/anh-dau-v1', alt: 'Bếp mẫu chữ L của WOTU: tủ dưới vân gỗ sồi, tủ trên trắng kem, đèn hắt dưới tủ, bàn ăn bốn ghế',
    bat: 'Xoay thử căn bếp', dang: 'Đang dựng bếp', mo: 'Mở hết cánh', dong: 'Đóng hết cánh', meo: 'Kéo để xoay, chạm cánh tủ để mở', tieuDe: 'tủ bếp',
    luuY: 'Màu trên màn hình lệch với tấm thật một chút. Trước khi đóng tủ, anh chị xem lại trên mẫu ván và kính thật.',
    phan: [
      { k: 'duoi', ten: 'Tủ dưới', loai: 'van', mau: VAN },
      { k: 'tren', ten: 'Tủ trên', loai: 'van', mau: VAN },
      { k: 'da', ten: 'Mặt đá', loai: 'da', mau: [
        { ma: 'trang', ten: 'Trắng vân nhẹ', van: '5007', hex: '#e6e4e3' }, { ma: 'kem', ten: 'Kem', van: '2619', hex: '#ded7cb' }, { ma: 'khoi', ten: 'Trắng vân khói', van: '5001', hex: '#dcdce0' },
        { ma: 'xam', ten: 'Xám vân mây', van: '2620', hex: '#c0c3c7' }, { ma: 'den', ten: 'Đen vân trắng', van: '5009', hex: '#2b2b2c' } ] },
      { k: 'kinh', ten: 'Kính ốp', loai: 'kinh', mau: [
        { ma: '40', ten: 'Trắng xanh', hex: '#cedbde' }, { ma: '42', ten: 'Xanh cốm nhạt', hex: '#cedbbd' }, { ma: '41', ten: 'Xanh ngọc nhạt', hex: '#b6d6d6' },
        { ma: '45', ten: 'Xanh ngọc', hex: '#4d9e97' }, { ma: '61', ten: 'Đất nung', hex: '#aa5533' }, { ma: '58', ten: 'Xanh đen', hex: '#333643' } ] },
    ],
    phoi: [
      { ten: 'Sồi và kem', m: { duoi: '411', tren: '101', da: 'trang', kinh: '40' } },
      { ten: 'Óc chó ấm', m: { duoi: '332', tren: '2625', da: 'kem', kinh: '42' } },
      { ten: 'Xanh than', m: { duoi: '215', tren: '101', da: 'khoi', kinh: '40' } },
      { ten: 'Bạc hà', m: { duoi: '590', tren: '411', da: 'trang', kinh: '42' } },
      { ten: 'Xám trầm', m: { duoi: '2627', tren: '2628', da: 'den', kinh: '58' } },
    ],
  },
  ngu: {
    duong: '/thu-mau-phong-ngu/', ten: 'Phòng ngủ', cham: ['op', 'vaiDau', 'tu'], goc: [['tong', 'Toàn cảnh'], ['tu', 'Tủ áo'], ['giuong', 'Giường'], ['ban', 'Bàn phấn']],
    anh: '/bep3d/ngu/anh-dau-v1', alt: 'Phòng ngủ mẫu của WOTU: tủ áo kịch trần vân gỗ sồi có khoang cánh kính, giường bọc nệm, tường đầu giường ốp ván, bàn trang điểm treo',
    bat: 'Xoay thử phòng ngủ', dang: 'Đang dựng phòng', mo: 'Mở hết tủ', dong: 'Đóng hết tủ', meo: 'Kéo để xoay, chạm cánh tủ, ngăn kéo để mở', tieuDe: 'phòng ngủ',
    luuY: 'Màu trên màn hình lệch với tấm thật một chút, màu vải chỉ để minh hoạ. Trước khi đóng tủ, anh chị xem lại trên mẫu ván thật.',
    phan: [
      { k: 'tu', ten: 'Tủ áo', loai: 'van', mau: VAN },
      { k: 'op', ten: 'Ốp tường', loai: 'van', mau: VAN },
      { k: 'giuong', ten: 'Giường', loai: 'van', mau: VAN },
      { k: 'vaiDau', ten: 'Vải bọc', loai: 'vai', mau: VAI },
    ],
    phoi: [
      { ten: 'Sồi và kem', m: { tu: '411', op: '411', giuong: '411', vaiDau: 'kem' } },
      { ten: 'Óc chó và be', m: { tu: '332', op: '2625', giuong: '332', vaiDau: 'cat' } },
      { ten: 'Trắng kem', m: { tu: '101', op: '411', giuong: '411', vaiDau: 'khoi' } },
      { ten: 'Bạc hà', m: { tu: '590', op: '101', giuong: '411', vaiDau: 'reu' } },
      { ten: 'Xám trầm', m: { tu: '2627', op: '2615', giuong: '2615', vaiDau: 'khoi' } },
    ],
  },
  khach: {
    duong: '/thu-mau-phong-khach/', ten: 'Phòng khách', cham: ['op', 'sofa', 'ke'], goc: [['tong', 'Toàn cảnh'], ['tv', 'Kệ TV'], ['ke', 'Tủ kệ'], ['sofa', 'Sofa']],
    anh: '/bep3d/khach/anh-dau-v1', alt: 'Phòng khách mẫu của WOTU: kệ TV treo vân óc chó, mảng ốp vân sồi có lam sóng, tủ kệ trang trí kịch trần, sofa góc màu kem',
    bat: 'Xoay thử phòng khách', dang: 'Đang dựng phòng', mo: 'Mở hết tủ', dong: 'Đóng hết tủ', meo: 'Kéo để xoay, chạm cánh tủ, ngăn kéo để mở', tieuDe: 'phòng khách',
    luuY: 'Màu trên màn hình lệch với tấm thật một chút, màu vải chỉ để minh hoạ. Trước khi đóng tủ, anh chị xem lại trên mẫu ván thật.',
    phan: [
      { k: 'ke', ten: 'Kệ TV', loai: 'van', mau: VAN },
      { k: 'op', ten: 'Mảng ốp', loai: 'van', mau: VAN },
      { k: 'tu', ten: 'Tủ kệ', loai: 'van', mau: VAN },
      { k: 'sofa', ten: 'Sofa', loai: 'vai', mau: VAI },
    ],
    phoi: [
      { ten: 'Óc chó và sồi', m: { ke: '332', op: '411', tu: '332', sofa: 'kem' } },
      { ten: 'Sồi sáng', m: { ke: '411', op: '2625', tu: '411', sofa: 'cat' } },
      { ten: 'Xanh than', m: { ke: '411', op: '411', tu: '215', sofa: 'khoi' } },
      { ten: 'Mật ong', m: { ke: '2605', op: '101', tu: '2605', sofa: 'reu' } },
      { ten: 'Nâu trầm', m: { ke: '407', op: '2615', tu: '407', sofa: 'dat' } },
    ],
  },
};
export const nhanMa = (loai: string, m: Mau) => (loai === 'van' ? `mã ${m.ma}` : loai === 'kinh' ? `kính VP ${m.ma}` : loai === 'vai' ? 'màu minh hoạ' : 'vân minh hoạ');
