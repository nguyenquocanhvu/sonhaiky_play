// Dữ liệu tĩnh của Sơn Hải Ký: ngũ hành, cảnh giới, nhân vật, công pháp, yêu thú.
export const TAU = Math.PI * 2;

export const ELEMENTS = {
  kim: { id: 'kim', name: 'Kim', glyph: '金', color: '#f2d98b', bright: '#fff5cf', dark: '#6f5524' },
  moc: { id: 'moc', name: 'Mộc', glyph: '木', color: '#82dd86', bright: '#d8ffd2', dark: '#285c3a' },
  thuy: { id: 'thuy', name: 'Thủy', glyph: '水', color: '#6dd6fb', bright: '#d4f6ff', dark: '#1d4b72' },
  hoa: { id: 'hoa', name: 'Hỏa', glyph: '火', color: '#ff8656', bright: '#ffe0b0', dark: '#732819' },
  tho: { id: 'tho', name: 'Thổ', glyph: '土', color: '#e5b968', bright: '#ffe9bb', dark: '#6b4a20' },
};
export const ELEMENT_IDS = ['kim', 'moc', 'thuy', 'hoa', 'tho'];
// Hệ khắc: Kim khắc Mộc, Mộc khắc Thổ, Thổ khắc Thủy, Thủy khắc Hỏa, Hỏa khắc Kim.
export const COUNTERS = { kim: 'moc', moc: 'tho', tho: 'thuy', thuy: 'hoa', hoa: 'kim' };
// Tương sinh: Kim sinh Thủy, Thủy sinh Mộc, Mộc sinh Hỏa, Hỏa sinh Thổ, Thổ sinh Kim.
export const GENERATES = { kim: 'thuy', thuy: 'moc', moc: 'hoa', hoa: 'tho', tho: 'kim' };
export const COUNTER_BONUS = 1.4;

export const REALMS = [
  { name: 'Luyện Khí', min: 1, desc: 'Dẫn khí nhập thể' },
  { name: 'Trúc Cơ', min: 5, desc: 'Xây nền đạo cơ' },
  { name: 'Kết Đan', min: 10, desc: 'Kết thành kim đan' },
  { name: 'Nguyên Anh', min: 15, desc: 'Nguyên anh xuất khiếu' },
  { name: 'Hóa Thần', min: 20, desc: 'Thần thức thông thiên' },
];
export function realmIndexForLevel(level) {
  let idx = 0;
  for (let i = 0; i < REALMS.length; i++) if (level >= REALMS[i].min) idx = i;
  return idx;
}
export function xpForLevel(level) {
  return Math.floor(9 + level * 4 + Math.pow(level, 1.38));
}
export function formatTime(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}
export function pairKey(a, b) {
  const o = ['kim', 'thuy', 'moc', 'hoa', 'tho'];
  return o.indexOf(a) < o.indexOf(b) ? `${a}-${b}` : `${b}-${a}`;
}

export const DIFFICULTIES = [
  { id: 'de', name: 'Luyện Khí', tier: 'Dễ', desc: 'Yêu thú yếu hơn · Điểm ×1', hpMul: 0.8, dmgMul: 0.8, spawnMul: 0.9, scoreMul: 1 },
  { id: 'thuong', name: 'Trúc Cơ', tier: 'Thường', desc: 'Cân bằng · Điểm ×1,5', hpMul: 1, dmgMul: 1, spawnMul: 1, scoreMul: 1.5 },
  { id: 'kho', name: 'Hóa Thần', tier: 'Khó', desc: 'Yêu thú hung hãn · Điểm ×2,2', hpMul: 1.35, dmgMul: 1.3, spawnMul: 1.18, scoreMul: 2.2 },
];
export const DIFFICULTY_BY_ID = Object.fromEntries(DIFFICULTIES.map((d) => [d.id, d]));

export const CHARACTERS = [
  {
    id: 'linhNguyet', name: 'Linh Nguyệt', epithet: 'Thu Thủy Kiếm Cơ', element: 'thuy', signature: 'luuThuy',
    hp: 112, speed: 190, might: 1.0, regen: 0.35,
    style: 'Kiếm khí tầm trung, cân bằng công thủ.',
    quote: '“Nước mềm mà xuyên đá. Kiếm ta chẳng cần gấp gáp.”',
    ratings: { damage: 3, defense: 3, mobility: 4 },
    ult: {
      name: 'Huyền Minh Hải Triều', avatar: 'Huyền Vũ Pháp Tướng',
      desc: 'Huyền Vũ hiện sau lưng, mỗi 2 giây phóng ba đợt sóng lớn xuyên qua yêu thú.',
      cooldown: 2.0, color: '#6dd6fb',
    },
  },
  {
    id: 'xichVu', name: 'Xích Vũ', epithet: 'Liệt Hỏa Chân Nhân', element: 'hoa', signature: 'xichViem',
    hp: 94, speed: 184, might: 1.16, regen: 0.3,
    style: 'Hỏa cầu nổ diện rộng, sát thương cao.',
    quote: '“Lửa không chờ ai. Đã cháy, ắt thành tro.”',
    ratings: { damage: 5, defense: 2, mobility: 4 },
    ult: {
      name: 'Phượng Hoàng Phần Thiên', avatar: 'Phượng Hoàng Pháp Tướng',
      desc: 'Phượng hoàng giang cánh, mỗi 2,2 giây giáng hỏa vũ xuống nơi yêu thú tụ họp.',
      cooldown: 2.2, color: '#ff8656',
    },
  },
  {
    id: 'vanSinh', name: 'Vân Sinh', epithet: 'Thần Mộc Đạo Sĩ', element: 'moc', signature: 'thanhDang',
    hp: 128, speed: 176, might: 0.96, regen: 0.5,
    style: 'Roi mộc cận chiến, trâu bò và hồi phục.',
    quote: '“Rễ cây kiên nhẫn hơn mọi lưỡi dao. Ta cũng vậy.”',
    ratings: { damage: 3, defense: 5, mobility: 3 },
    ult: {
      name: 'Thông Thiên Thần Mộc', avatar: 'Cổ Mộc Pháp Tướng',
      desc: 'Thần mộc vươn rễ, mỗi 1,9 giây trói và nghiền nát yêu thú quanh thân, đồng thời hồi máu.',
      cooldown: 1.9, color: '#82dd86',
    },
  },
];
export const CHARACTER_BY_ID = Object.fromEntries(CHARACTERS.map((c) => [c.id, c]));

export const TIER_NAMES = ['Nhập Môn', 'Tiểu Thành', 'Thuần Thục', 'Đại Thành', 'Viên Mãn'];

export const STATS = {
  thePhach: { id: 'thePhach', name: 'Thể Phách Cường Kiện', icon: 'heart', max: 6, short: '+12% HP tối đa', per: 12, unit: '% HP tối đa', healOnPick: true },
  linhLuc: { id: 'linhLuc', name: 'Linh Lực Bành Trướng', icon: 'flame', max: 6, short: '+13% sát thương', per: 13, unit: '% sát thương pháp thuật' },
  thanPhap: { id: 'thanPhap', name: 'Thần Pháp Tốc Hành', icon: 'wind', max: 5, short: '+7% tốc chạy', per: 7, unit: '% tốc độ di chuyển' },
  huyenCong: { id: 'huyenCong', name: 'Huyền Công Tinh Tiến', icon: 'spiral', max: 5, short: '+9% tốc niệm chú', per: 9, unit: '% tốc độ niệm chú' },
  hoThe: { id: 'hoThe', name: 'Hộ Thể Kim Quang', icon: 'shield', max: 5, short: '-6% sát thương nhận', per: 6, unit: '% sát thương nhận vào' },
  hoiNguyen: { id: 'hoiNguyen', name: 'Hồi Nguyên Tức', icon: 'leaf', max: 5, short: '+0,7 HP hồi mỗi giây', per: 0.7, unit: 'HP hồi mỗi giây' },
  thuLinh: { id: 'thuLinh', name: 'Thâu Linh Nhập Khí', icon: 'magnet', max: 5, short: '+18% tầm hút · +10% linh khí', per: 18, unit: '% tầm hút linh khí' },
  satY: { id: 'satY', name: 'Sát Ý Thấu Cốt', icon: 'eye', max: 6, short: '+5% bạo kích · +3% sát thương', per: 5, unit: '% tỉ lệ bạo kích' },
};
export const STAT_IDS = Object.keys(STATS);

// Công pháp. Chỉ công pháp bản mệnh (sig) đạt cấp 5 và mở Đại Chiêu của nhân vật.
export const SPELLS = {
  luuThuy: {
    id: 'luuThuy', name: 'Lưu Thủy Kiếm', element: 'thuy', sig: 'linhNguyet', icon: 'luuThuy', maxLv: 5,
    cd: [0, 0.95, 0.88, 0.82, 0.75, 0.68], dmg: [0, 15, 18, 22, 27, 32], count: [0, 1, 1, 2, 2, 3],
    levels: [
      'Phóng một đạo kiếm khí thủy ba về yêu thú gần nhất, xuyên qua 1 mục tiêu.',
      'Phóng hai đạo kiếm khí hình trăng lưỡi liềm, xuyên qua 2 yêu thú.',
      'Kiếm khí lớn và xuyên qua 3 yêu thú.',
      'Phóng ba đạo thủy nguyệt, sát thương tăng mạnh.',
      'Phóng năm đạo thủy nguyệt xuyên qua mọi yêu thú. Giác tỉnh Đại Chiêu: Huyền Minh Hải Triều.',
    ],
  },
  xichViem: {
    id: 'xichViem', name: 'Xích Viêm Cầu', element: 'hoa', sig: 'xichVu', icon: 'xichViem', maxLv: 5,
    cd: [0, 1.15, 1.07, 1.0, 0.92, 0.84], dmg: [0, 22, 26, 31, 37, 44], count: [0, 1, 2, 2, 3, 4],
    levels: [
      'Ném hỏa cầu truy đuổi yêu thú gần nhất, nổ tung thành vòng lửa.',
      'Phóng hai hỏa cầu, bán kính nổ lớn hơn.',
      'Hỏa cầu nổ để lại vũng lửa thiêu đốt yêu thú trong 2 giây.',
      'Phóng ba hỏa cầu, sát thương và bán kính nổ tăng.',
      'Phóng bốn hỏa cầu, vũng lửa kéo dài hơn. Giác tỉnh Đại Chiêu: Phượng Hoàng Phần Thiên.',
    ],
  },
  thanhDang: {
    id: 'thanhDang', name: 'Thanh Đằng Tiên', element: 'moc', sig: 'vanSinh', icon: 'thanhDang', maxLv: 5,
    cd: [0, 0.86, 0.78, 0.70, 0.62, 0.54], dmg: [0, 17, 20, 24, 28, 33], count: [0, 1, 1, 1, 2, 3],
    levels: [
      'Quất roi mộc theo hướng yêu thú gần nhất, đánh trúng mọi kẻ trong vòng cung.',
      'Roi dài và rộng hơn, sát thương tăng.',
      'Mỗi roi sinh gốc gai tại đầu roi, nghiền nát và làm chậm yêu thú.',
      'Quất hai roi liên tiếp, quét sạch yêu thú quanh thân.',
      'Quất ba roi, gốc gai nở hoa độc. Giác tỉnh Đại Chiêu: Thông Thiên Thần Mộc.',
    ],
  },
  phiKiem: {
    id: 'phiKiem', name: 'Phi Kiếm Quyết', element: 'kim', sig: null, icon: 'phiKiem', maxLv: 4,
    cd: [0, 1.25, 1.15, 1.05, 0.94], dmg: [0, 19, 23, 28, 34], count: [0, 1, 2, 3, 4],
    levels: [
      'Phóng một thanh phi kiếm xuyên qua 2 yêu thú.',
      'Phóng hai thanh phi kiếm, sát thương tăng.',
      'Phóng ba thanh phi kiếm, xuyên qua 3 yêu thú.',
      'Phóng bốn thanh phi kiếm, xuyên qua 4 yêu thú.',
    ],
  },
  kimLuan: {
    id: 'kimLuan', name: 'Kim Luân Hộ Thân', element: 'kim', sig: null, icon: 'kimLuan', maxLv: 4,
    cd: [0, 0, 0, 0, 0], dmg: [0, 11, 13, 16, 19], count: [0, 2, 2, 3, 4],
    levels: [
      'Hai kim luân xoay quanh thân, nghiền nát yêu thú chạm phải.',
      'Kim luân to và sát thương hơn.',
      'Ba kim luân xoay quanh thân.',
      'Bốn kim luân, sát thương và tốc độ xoay tăng.',
    ],
  },
  phiepDiep: {
    id: 'phiepDiep', name: 'Phi Diệp Kiếm Trận', element: 'moc', sig: null, icon: 'phiepDiep', maxLv: 4,
    cd: [0, 1.1, 1.0, 0.92, 0.84], dmg: [0, 10, 12, 14, 17], count: [0, 3, 4, 5, 7],
    levels: [
      'Phóng ba lá kiếm theo hình quạt về phía yêu thú gần nhất.',
      'Phóng bốn lá kiếm, sát thương tăng.',
      'Phóng năm lá kiếm, mỗi lá xuyên qua 2 yêu thú.',
      'Phóng bảy lá kiếm, sát thương tăng mạnh.',
    ],
  },
  hanBang: {
    id: 'hanBang', name: 'Hàn Băng Châm', element: 'thuy', sig: null, icon: 'hanBang', maxLv: 4,
    cd: [0, 1.2, 1.1, 1.0, 0.9], dmg: [0, 17, 20, 24, 29], count: [0, 1, 2, 3, 4],
    levels: [
      'Phóng băng châm làm yêu thú chậm 35% trong 1,6 giây.',
      'Phóng hai băng châm, sát thương tăng.',
      'Ba băng châm; trúng đích vỡ thành mảnh băng gây sát thương lan.',
      'Bốn băng châm, sát thương và thời gian làm chậm tăng.',
    ],
  },
  lietHoaPhu: {
    id: 'lietHoaPhu', name: 'Liệt Hỏa Phù', element: 'hoa', sig: null, icon: 'lietHoaPhu', maxLv: 4,
    cd: [0, 1.8, 1.65, 1.5, 1.35], dmg: [0, 26, 31, 37, 44], count: [0, 1, 2, 3, 4],
    levels: [
      'Vẽ hỏa phù dưới chân một yêu thú, sau nửa giây bùng nổ.',
      'Hai hỏa phù, sát thương tăng.',
      'Ba hỏa phù, để lại vệt lửa thiêu đốt.',
      'Bốn hỏa phù, vệt lửa kéo dài và gây bỏng mạnh hơn.',
    ],
  },
  diaThu: {
    id: 'diaThu', name: 'Địa Thứ Thuật', element: 'tho', sig: null, icon: 'diaThu', maxLv: 4,
    cd: [0, 1.5, 1.38, 1.25, 1.12], dmg: [0, 21, 25, 30, 36], count: [0, 1, 2, 3, 4],
    levels: [
      'Làm đá nhọn trồi lên dưới chân một yêu thú, hất văng kẻ địch.',
      'Hai mũi địa thứ, sát thương tăng.',
      'Ba mũi địa thứ, bán kính trồi đá rộng hơn.',
      'Bốn mũi địa thứ, uy lực chấn động tăng mạnh.',
    ],
  },
  huyenThach: {
    id: 'huyenThach', name: 'Huyền Thạch Trấn', element: 'tho', sig: null, icon: 'huyenThach', maxLv: 4,
    cd: [0, 2.6, 2.4, 2.2, 2.0], dmg: [0, 32, 38, 45, 53], count: [0, 1, 2, 3, 4],
    levels: [
      'Triệu hồi một huyền thạch rơi xuống đầu yêu thú gần nhất, gây choáng 0,4 giây.',
      'Hai huyền thạch, sát thương tăng.',
      'Ba huyền thạch, bán kính nổ lớn hơn.',
      'Bốn huyền thạch, rơi nhanh và gây choáng lâu hơn.',
    ],
  },
};
export const SPELL_IDS = Object.keys(SPELLS);
export const STARTER_SPELLS = { linhNguyet: 'luuThuy', xichVu: 'xichViem', vanSinh: 'thanhDang' };

// Hợp kích khi sở hữu hai công pháp tương sinh.
export const FUSIONS = [
  { key: 'kim-thuy', a: 'kim', b: 'thuy', name: 'Hàn Phong Toái Ảnh', element: 'thuy', interval: 4.0, icon: 'fusionIce',
    desc: 'Mỗi 4 giây: sóng băng lan khắp thân, gây sát thương và làm chậm 45% yêu thú xung quanh.' },
  { key: 'thuy-moc', a: 'thuy', b: 'moc', name: 'Thanh Liên Hồi Sinh', element: 'moc', interval: 3.0, icon: 'fusionLotus',
    desc: 'Mỗi 3 giây: sen xanh nở rộ, hồi 1,8% HP tối đa và đẩy lùi yêu thú áp sát.' },
  { key: 'moc-hoa', a: 'moc', b: 'hoa', name: 'Liệt Hỏa Đằng Xà', element: 'hoa', interval: 2.6, icon: 'fusionVine',
    desc: 'Mỗi 2,6 giây: dây leo lửa phun trào dưới chân yêu thú gần nhất, để lại vùng thiêu đốt.' },
  { key: 'hoa-tho', a: 'hoa', b: 'tho', name: 'Dung Nham Địa Mạch', element: 'tho', interval: 3.4, icon: 'fusionLava',
    desc: 'Mỗi 3,4 giây: hai vết nứt dung nham phun lên, thiêu đốt yêu thú trong 3 giây.' },
  { key: 'tho-kim', a: 'tho', b: 'kim', name: 'Canh Thạch Toái Nhạc', element: 'kim', interval: 3.0, icon: 'fusionShard',
    desc: 'Mỗi 3 giây: mười mảnh kim thạch bắn tỏa khắp mười phương, xuyên qua yêu thú.' },
];
export const FUSION_BY_KEY = Object.fromEntries(FUSIONS.map((f) => [f.key, f]));

// Yêu thú thường gặp. Mỗi con có hệ, dáng vẽ, cách di chuyển và chiêu riêng.
export const ENEMIES = {
  sinhsinh: {
    id: 'sinhsinh', name: 'Sinh Sinh', element: 'kim', hp: 22, speed: 76, dmg: 8, r: 19, xp: 2, pet: 'Vượn tai trắng',
    role: 'lao tới', minT: 0, weight: 11,
  },
  locthuc: {
    id: 'locthuc', name: 'Lộc Thục', element: 'tho', hp: 31, speed: 64, dmg: 10, r: 22, xp: 3, pet: 'Ngựa vằn hổ',
    role: 'phi nước đại', minT: 0, weight: 9,
  },
  phiphi: {
    id: 'phiphi', name: 'Phỉ Phỉ', element: 'moc', hp: 18, speed: 92, dmg: 7, r: 16, xp: 2, pet: 'Cầy bờm trắng',
    role: 'nhảy vồ', minT: 15, weight: 9,
  },
  maman: {
    id: 'maman', name: 'Man Man', element: 'thuy', hp: 20, speed: 62, dmg: 8, r: 17, xp: 2, pet: 'Chim một cánh',
    role: 'bắn thủy cầu', minT: 50, weight: 9, range: 190,
  },
  luc: {
    id: 'luc', name: 'Lục', element: 'thuy', hp: 26, speed: 86, dmg: 9, r: 18, xp: 2, pet: 'Cá có cánh sườn',
    role: 'lượn lượn', minT: 95, weight: 8,
  },
  cuvihu: {
    id: 'cuvihu', name: 'Cửu Vĩ Hồ', element: 'hoa', hp: 30, speed: 70, dmg: 9, r: 20, xp: 3, pet: 'Cáo chín đuôi',
    role: 'bắn hồ hỏa', minT: 140, weight: 8, range: 220,
  },
  tatphuong: {
    id: 'tatphuong', name: 'Tất Phương', element: 'hoa', hp: 28, speed: 74, dmg: 10, r: 19, xp: 3, pet: 'Hỏa điểu một chân',
    role: 'bắn hỏa vũ', minT: 200, weight: 8, range: 230,
  },
  degiang: {
    id: 'degiang', name: 'Đế Giang', element: 'kim', hp: 42, speed: 68, dmg: 12, r: 23, xp: 4, pet: 'Đầu người thân chim',
    role: 'bắn tứ vũ', minT: 300, weight: 6, range: 250,
  },
  quy: {
    id: 'quy', name: 'Quỳ', element: 'tho', hp: 55, speed: 52, dmg: 13, r: 25, xp: 5, pet: 'Trâu một chân',
    role: 'dậm đất', minT: 380, weight: 6,
  },
};
export const ENEMY_IDS = Object.keys(ENEMIES);

export const BOSSES = [
  {
    id: 'ungquan', name: 'Ưng Quán', title: 'Bá Chủ Thước Sơn', element: 'kim', time: 300, r: 52, dmg: 18, xp: 90,
    minHp: 2400, fightSeconds: 25, speed: 64, color: '#f2d98b',
    intro: 'Một tiếng ưng dài xé toạc mây trời Thước Sơn.',
  },
  {
    id: 'tuonglieu', name: 'Tương Liễu', title: 'Cửu Đầu Xà Vương', element: 'moc', time: 600, r: 56, dmg: 22, xp: 160,
    minHp: 5200, fightSeconds: 31, speed: 44, color: '#82dd86',
    intro: 'Chín cái đầu nghển lên từ lòng đất Nữu Dương.',
  },
  {
    id: 'thienkiep', name: 'Thiên Kiếp', title: 'Lôi Vân Sơn Hải', element: 'moc', time: 900, r: 62, dmg: 26, xp: 0,
    minHp: 9800, fightSeconds: 38, speed: 30, color: '#9fdcff', final: true,
    intro: 'Trời nổi giông. Sấm Sơn Hải giáng xuống thử đạo tâm người.',
  },
];
export const BOSS_BY_ID = Object.fromEntries(BOSSES.map((b) => [b.id, b]));
export const BOSS_TIMES = BOSSES.map((b) => b.time);

// Ngũ đại vùng đất xưa. Mỗi vùng kéo dài 3 phút, nối tiếp nhau thành cuộn bản đồ vô tận.
export const REGION_SECONDS = 180;
export const REGIONS = [
  {
    id: 'thanhkhau', name: 'Núi Thanh Khâu', sub: 'Rừng thiêng chín đuôi', accent: '#83e3c4', accent2: '#ffd28a',
    top: '#1b403c', bottom: '#091a1e', pattern: '#9ad9ba', landmark: 'pillar',
    flora: 'Đèn cáo bay lơ lửng giữa rừng trúc.'
  },
  {
    id: 'thocSon', name: 'Thước Sơn', sub: 'Núi đá xương rồng', accent: '#f0c478', accent2: '#8fd8ff',
    top: '#3b3227', bottom: '#15110e', pattern: '#e2bd80', landmark: 'stones',
    flora: 'Đá cổ xếp thành thạch trận giữa sương khói.'
  },
  {
    id: 'nuuduong', name: 'Nữu Dương', sub: 'Đồng hoang tím biếc', accent: '#c7a7ff', accent2: '#ffcf8c',
    top: '#342c4a', bottom: '#141020', pattern: '#c5a5ef', landmark: 'circle',
    flora: 'Hoa dại tím mọc giữa những vòng tròn thạch trận.'
  },
  {
    id: 'songe', name: 'Sông Để', sub: 'Dòng nước chở trăng', accent: '#7be0ef', accent2: '#ffe2a0',
    top: '#1a3a4c', bottom: '#081624', pattern: '#86d7e8', landmark: 'gate',
    flora: 'Sóng bạc gợn dưới chân cổng đá rêu phong.'
  },
  {
    id: 'bientay', name: 'Biển Tây', sub: 'Mép trời đèn hoa đăng', accent: '#9fb8ff', accent2: '#ffbf7a',
    top: '#1d2b58', bottom: '#070b1d', pattern: '#9cb6f2', landmark: 'lanterns',
    flora: 'Đèn trời trôi về phía chân trời không ngủ.'
  },
];
export function regionIndexAt(elapsed) {
  return Math.min(REGIONS.length - 1, Math.floor(elapsed / REGION_SECONDS));
}

// Bốn sắc trời: Bình Minh, Chính Ngọ, Hoàng Hôn, Đêm Huyền.
export const TIME_PHASE_SECONDS = 225;
export const TIME_PHASES = [
  {
    name: 'Bình Minh', sky: ['#14293a', '#755466', '#efa36d'], sun: '#ffe2ae', sunGlow: '#ffb37a', night: 0.12,
    far: '#6f7e95', mid: '#3b4c63', near: '#1c2b3d', haze: '#f2b58d', cloud: '#f6c6a8', star: 0,
  },
  {
    name: 'Chính Ngọ', sky: ['#1c5a7c', '#4fa3b8', '#cbe6d6'], sun: '#fff7d4', sunGlow: '#ffe7a6', night: 0,
    far: '#7fa7b3', mid: '#4d7a83', near: '#264851', haze: '#d8f1e5', cloud: '#eff9f2', star: 0,
  },
  {
    name: 'Hoàng Hôn', sky: ['#1a1638', '#693568', '#df725e'], sun: '#ffd49a', sunGlow: '#ff8d6a', night: 0.35,
    far: '#80608d', mid: '#4b3862', near: '#261f3c', haze: '#f1997b', cloud: '#f4a386', star: 0.25,
  },
  {
    name: 'Đêm Huyền', sky: ['#040a19', '#0b223d', '#183b58'], sun: '#d9efff', sunGlow: '#82b9de', night: 1,
    far: '#213e5c', mid: '#142b43', near: '#0a192a', haze: '#5f9bb0', cloud: '#8cc2d2', star: 1,
  },
];

// Mảnh ký ức mở khóa, lưu bằng localStorage.
export const MEMORIES = [
  {
    id: 'm1', title: 'Hơi Ấm Thanh Khâu', place: 'Núi Thanh Khâu',
    hint: 'Sống sót qua ba phút đầu tại Núi Thanh Khâu.',
    text: 'Người xưa kể: giữa rừng Thanh Khâu có con cáo chín đuôi, tiếng kêu như trẻ thơ. Ai nghe thấy mà không ngoảnh đầu thì qua được cửa núi.'
  },
  {
    id: 'm2', title: 'Cánh Ưng Thước Sơn', place: 'Thước Sơn',
    hint: 'Đánh bại Ưng Quán tại Thước Sơn.',
    text: 'Thước Sơn quanh năm mây phủ. Ưng Quán giữ đỉnh núi, cánh trải che cả mặt trời. Kẻ thắng nó, núi mới chịu mở lối.'
  },
  {
    id: 'm3', title: 'Pháp Tướng Giác Tỉnh', place: 'Đạo Tâm',
    hint: 'Đưa công pháp bản mệnh lên cấp 5 để mở Đại Chiêu.',
    text: 'Pháp tướng không phải bóng ma. Đó là phần đạo tâm đã đủ lớn để đứng sau lưng người, cùng người ra tay khi kiếp nạn ập tới.'
  },
  {
    id: 'm4', title: 'Sóng Bạc Sông Để', place: 'Sông Để',
    hint: 'Sống sót đến phút thứ chín, chạm bờ Sông Để.',
    text: 'Nước Sông Để trong đến mức thấy cả mây trôi dưới đáy. Người đi qua đây thường nghe tiếng chuông xa, như có ai gọi tên mình từ tiền kiếp.'
  },
  {
    id: 'm5', title: 'Đèn Trời Biển Tây', place: 'Biển Tây',
    hint: 'Sống sót đến phút thứ mười hai, bước vào Biển Tây.',
    text: 'Đèn trời thả từ Biển Tây không tắt. Người ta nói mỗi ngọn đèn là một lời hứa còn dang dở, trôi mãi tới khi có người nhận lấy.'
  },
  {
    id: 'm6', title: 'Cửu Đầu Vương Giáng Thế', place: 'Nữu Dương',
    hint: 'Đánh bại Tương Liễu, rắn chín đầu.',
    text: 'Tương Liễu nằm dưới đất Nữu Dương, thân như gò núi. Chín đầu nó chia nhau canh giữ chín nẻo đường, không đầu nào chịu ngủ.'
  },
  {
    id: 'm7', title: 'Kiếp Trọn Vẹn', place: 'Thiên Kiếp Đài',
    hint: 'Đánh bại Thiên Kiếp để kết thúc một kiếp.',
    text: 'Sấm Sơn Hải không phải hình phạt, mà là câu hỏi cuối cùng. Ai đứng vững trước nó sẽ hiểu vì sao mình đã đi suốt chặng đường dài.'
  },
  {
    id: 'm8', title: 'Tam Đạo Quy Nhất', place: 'Vạn Kiếp',
    hint: 'Kết thúc một kiếp với cả ba nhân vật.',
    text: 'Thủy mềm, Hỏa liệt, Mộc bền. Ba con đường khác nhau, cùng dẫn về một đỉnh núi. Đó là điều Sơn Hải Ký muốn kể.'
  },
];
export const MEMORY_BY_ID = Object.fromEntries(MEMORIES.map((m) => [m.id, m]));
