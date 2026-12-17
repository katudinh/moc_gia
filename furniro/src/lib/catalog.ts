import { categoryList } from './data';
import type { Product } from './types';

export type ProductDetails = {
  sku: string;
  rating: number;
  reviewCount: number;
  summary: string;
  description: string[];
  sizes: string[];
  colors: { name: string; value: string }[];
  tags: string[];
  specs: { label: string; value: string }[];
  gallery: string[];
};

const copy: Record<Product['category'], { summary: string; description: string[]; material: string }> = {
  dining: {
    summary:
      'Thiết kế dành cho những bữa cơm sum vầy và buổi sáng thong thả, kết hợp khung gỗ tự nhiên chắc chắn cùng lớp sơn mờ dễ lau chùi và ấm áp dưới ánh đèn.',
    description: [
      'Mỗi sản phẩm phòng ăn tại Mộc Gia đều được chế tác từ gỗ tự nhiên đạt chuẩn khai thác bền vững, trải qua quy trình sấy tẩm chống cong vênh, mối mọt phù hợp với khí hậu Việt Nam.',
      'Tỷ lệ kích thước được tính toán khoa học theo vóc dáng người Việt, dễ dàng phối hợp cùng nhiều dòng bàn ghế trong bộ sưu tập. Chân ghế trang bị đệm nỉ chống trầy xước sàn nhà.',
    ],
    material: 'Gỗ sồi tự nhiên, sơn phủ mờ cao cấp',
  },
  living: {
    summary:
      'Lòng ngồi rộng rãi, đệm mút đàn hồi cao và khung gỗ vững chãi — điểm nhấn tinh tế mang lại cảm giác thư thái cho cả gia đình mỗi tối sum họp.',
    description: [
      'Khung chịu lực làm từ gỗ cứng đã qua xử lý nhiệt, kết hợp hệ thống đệm mút D40 đàn hồi cao bọc lông vũ mềm mại, giữ phom dáng đẹp suốt nhiều năm sử dụng.',
      'Vải bọc dệt mật độ cao hạn chế xù lông và phai màu, dễ vệ sinh và thân thiện với gia đình có trẻ nhỏ hoặc thú cưng.',
    ],
    material: 'Khung gỗ tự nhiên, vải linen cao cấp',
  },
  bedroom: {
    summary:
      'Đường nét tối giản và chất liệu dịu nhẹ biến phòng ngủ thành chốn nghỉ ngơi yên bình. Lắp ráp chắc chắn, vận hành êm ái không gây tiếng ồn.',
    description: [
      'Bộ sưu tập phòng ngủ Mộc Gia được thiết kế hướng đến giấc ngủ trọn vẹn: các góc cạnh bo tròn an toàn, bản lề giảm chấn êm ái và bề mặt hoàn thiện mịn tay.',
      'Tông màu trung tính hài hòa với nhiều phong cách ga gối, dễ dàng kết hợp cùng tủ đầu giường và đèn ngủ đồng bộ.',
    ],
    material: 'Gỗ tần bì tự nhiên, vải cotton cao cấp',
  },
  lighting: {
    summary:
      'Ánh sáng ấm áp, dịu mắt tạo chiều sâu cho mọi góc nhỏ trong ngôi nhà. Chao đèn tán sáng đều kết hợp chân đế vững chắc.',
    description: [
      'Mỗi chiếc đèn được lắp ráp và kiểm định an toàn điện kỹ lưỡng. Chao đèn chất liệu tự nhiên giúp ánh sáng lan tỏa mềm mại, không gây chói mắt khi đọc sách hay thư giãn.',
      'Tương thích với bóng LED đui E27 tiết kiệm điện (tối đa 12W), dễ dàng thay đổi độ sáng theo nhu cầu sử dụng.',
    ],
    material: 'Thép sơn tĩnh điện, chao vải lanh',
  },
  decor: {
    summary:
      'Những điểm nhấn tinh tế làm nên cá tính cho tổ ấm. Dễ dàng bài trí trên kệ sách, bàn trà hay mảng tường phòng khách.',
    description: [
      'Các món đồ trang trí Mộc Gia được hoàn thiện tỉ mỉ với số lượng giới hạn, giữ nguyên vẻ đẹp tự nhiên của từng đường vân gỗ và lớp men thủ công.',
      'Phù hợp kết hợp cùng cây xanh, sách và các phụ kiện dệt may. Lau sạch nhanh chóng chỉ với khăn mềm khô.',
    ],
    material: 'Gốm thủ công & gỗ tự nhiên',
  },
};

const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

export function categoryLabel(p: Pick<Product, 'category'>) {
  return categoryList.find((c) => c.id === p.category)?.label ?? p.category;
}

export function productDetails(p: Product, catalog: Product[]): ProductDetails {
  const h = hash(p.id);
  const c = copy[p.category];
  const sameCategory = catalog.filter((x) => x.category === p.category && x.image !== p.image);
  const others = catalog.filter((x) => x.image !== p.image && !sameCategory.includes(x));
  const gallery = [p.image, ...new Set([...sameCategory, ...others].map((x) => x.image))].slice(0, 4);

  return {
    sku: p.sku || `MG-${p.id.slice(0, 4).toUpperCase()}`,
    rating: 4.5 + ((h % 3) * 0.25 > 0.5 ? 0.5 : (h % 3) * 0.25),
    reviewCount: 3 + (h % 6),
    summary: c.summary,
    description: c.description,
    sizes: ['Tiêu chuẩn', 'Lớn', 'Nhỏ gọn'],
    colors: [
      { name: 'Gỗ tự nhiên', value: '#b88e2f' },
      { name: 'Đen nhám', value: '#222222' },
      { name: 'Xám ghi', value: '#7c818a' },
    ],
    tags: [categoryLabel(p), 'Nội thất', 'Mộc Gia', 'Gỗ tự nhiên'],
    specs: [
      { label: 'Danh mục', value: categoryLabel(p) },
      { label: 'Chất liệu', value: c.material },
      { label: 'Kích thước', value: `${80 + (h % 120)} × ${45 + (h % 50)} × ${40 + (h % 60)} cm` },
      { label: 'Trọng lượng', value: `${4 + (h % 40)} kg` },
      { label: 'Lắp đặt', value: h % 2 ? 'Miễn phí lắp đặt tận nơi' : 'Giao nguyên khối sẵn dùng' },
      { label: 'Bảo hành', value: '24 tháng chính hãng' },
    ],
    gallery,
  };
}

export function relatedProducts(p: Product, catalog: Product[], count = 4) {
  const same = catalog.filter((x) => x.id !== p.id && x.category === p.category);
  const rest = catalog.filter((x) => x.id !== p.id && x.category !== p.category);
  return [...same, ...rest].slice(0, count);
}

export const sampleReviews = [
  {
    name: 'Nguyễn Minh Anh',
    rating: 5,
    date: '14/11/2026',
    text: 'Sản phẩm ngoài đời còn đẹp hơn trong ảnh. Màu gỗ ấm áp, hoàn thiện sắc nét và nhân viên giao lắp rất đúng hẹn.',
  },
  {
    name: 'Trần Quốc Bảo',
    rating: 5,
    date: '02/11/2026',
    text: 'Khung gỗ chắc chắn, ngồi rất êm. Đóng gói cẩn thận không một vết trầy xước khi vận chuyển.',
  },
  {
    name: 'Lê Thu Hà',
    rating: 4,
    date: '21/10/2026',
    text: 'Chất lượng vượt mong đợi trong tầm giá. Tư vấn viên hỗ trợ chọn màu vải rất nhiệt tình.',
  },
  {
    name: 'Phạm Hoàng Nam',
    rating: 5,
    date: '09/10/2026',
    text: 'Đây là lần thứ hai gia đình mình đặt nội thất tại Mộc Gia, món nào cũng bền đẹp và hài hòa không gian.',
  },
  {
    name: 'Vũ Ngọc Linh',
    rating: 5,
    date: '28/09/2026',
    text: 'Đặt vào phòng khách nhìn sang hẳn lên. Chất vải dễ vệ sinh và cực kỳ thoáng mát.',
  },
];

const groupLabels = {
  'Thông tin chung': [
    'Bộ sản phẩm gồm',
    'Mã mẫu',
    'Chất liệu phụ',
    'Kiểu dáng',
    'Chất liệu bọc',
    'Tông màu chủ đạo',
  ],
  'Đặc điểm sản phẩm': ['Chất liệu đệm', 'Bề mặt hoàn thiện', 'Tựa đầu điều chỉnh', 'Tải trọng tối đa', 'Xuất xứ'],
  'Kích thước': ['Chiều rộng', 'Chiều cao', 'Chiều sâu', 'Trọng lượng', 'Chiều cao mặt ngồi', 'Chiều cao chân'],
  'Bảo hành': [
    'Thời hạn bảo hành',
    'Hình thức bảo hành',
    'Phạm vi bảo hành',
    'Không bao gồm',
    'Bảo hành tận nhà',
  ],
} as const;

export const compareGroups = Object.entries(groupLabels).map(([title, labels]) => ({ title, labels: [...labels] }));

export function compareSpecs(p: Product): Record<string, string> {
  const h = hash(p.id);
  const pick = <T>(list: readonly T[], salt = 0) => list[(h >>> salt) % list.length];
  const seats = p.category === 'living' || p.category === 'dining';
  const cm = (base: number, spread: number, salt: number) => `${(base + ((h >>> salt) % spread)).toFixed(0)} cm`;
  const na = '—';
  return {
    'Bộ sản phẩm gồm': pick([`1 ${p.description.toLowerCase()}`, `1 ${p.name}, bộ phụ kiện lắp đặt`, `1 ${p.name}, sổ hướng dẫn bảo quản`]),
    'Mã mẫu': p.sku || `MG${100 + (h % 900)}`,
    'Chất liệu phụ': pick(['Gỗ sồi tự nhiên', 'Gỗ tần bì', 'Thép sơn tĩnh điện', 'Mây tự nhiên'], 1),
    'Kiểu dáng': seats ? pick(['Chữ L hiện đại', 'Băng thẳng', 'Module linh hoạt'], 2) : 'Độc lập',
    'Chất liệu bọc': seats || p.category === 'bedroom' ? pick(['Vải linen cao cấp', 'Nỉ dệt thô', 'Nhung mịn'], 3) : na,
    'Tông màu chủ đạo': pick(['Vàng gỗ tự nhiên', 'Kem yến mạch', 'Xám than', 'Nâu cát'], 4),
    'Chất liệu đệm': seats || p.category === 'bedroom' ? pick(['Mút D40 đàn hồi cao', 'Mút + Lông vũ', 'Lò xo túi độc lập'], 5) : na,
    'Bề mặt hoàn thiện': pick(['Sơn mờ tự nhiên', 'Sơn Satin', 'Dầu lau gỗ hữu cơ'], 6),
    'Tựa đầu điều chỉnh': seats ? pick(['Không', 'Có'], 7) : na,
    'Tải trọng tối đa': seats || p.category === 'bedroom' ? `${200 + (h % 15) * 10} kg` : na,
    'Xuất xứ': pick(['Việt Nam', 'Việt Nam (Gỗ nhập khẩu Bắc Mỹ)', 'Đan Mạch'], 8),
    'Chiều rộng': cm(seats ? 180 : 45, seats ? 90 : 50, 9),
    'Chiều cao': cm(seats ? 75 : 35, 35, 10),
    'Chiều sâu': cm(seats ? 80 : 30, 60, 11),
    'Trọng lượng': `${5 + (h % 55)} kg`,
    'Chiều cao mặt ngồi': seats ? cm(42, 6, 12) : na,
    'Chiều cao chân': seats || p.category === 'bedroom' ? cm(12, 10, 13) : na,
    'Thời hạn bảo hành': '24 tháng chính hãng Mộc Gia',
    'Hình thức bảo hành': 'Liên hệ hotline 1900 6868 hoặc email lienhe@mocgia.vn',
    'Phạm vi bảo hành': 'Lỗi kết cấu khung gỗ, đường may và phụ kiện kỹ thuật từ nhà sản xuất',
    'Không bao gồm': 'Hư hỏng do sử dụng sai mục đích, va đập mạnh hoặc hao mòn tự nhiên',
    'Bảo hành tận nhà': pick(['12 tháng', '24 tháng'], 14),
  };
}
