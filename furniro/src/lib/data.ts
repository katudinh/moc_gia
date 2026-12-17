import hero from '@/assets/photos/hero.webp';
import rangeDining from '@/assets/photos/range-dining.webp';
import rangeLiving from '@/assets/photos/range-living.webp';
import rangeBedroom from '@/assets/photos/range-bedroom.webp';
import roomInnerPeace from '@/assets/photos/room-inner-peace.webp';
import roomBrightDining from '@/assets/photos/room-bright-dining.webp';
import roomSoftRetreat from '@/assets/photos/room-soft-retreat.webp';
import roomFamilyTable from '@/assets/photos/room-family-table.webp';
import pageBanner from '@/assets/photos/page-banner.webp';
import galleryDesk from '@/assets/photos/gallery-desk.webp';
import galleryArmchair from '@/assets/photos/gallery-armchair.webp';
import galleryStools from '@/assets/photos/gallery-stools.webp';
import galleryDining from '@/assets/photos/gallery-dining.webp';
import galleryBedroom from '@/assets/photos/gallery-bedroom.webp';
import galleryBrick from '@/assets/photos/gallery-brick.webp';
import galleryFrame from '@/assets/photos/gallery-frame.webp';
import galleryKitchen from '@/assets/photos/gallery-kitchen.webp';

import type { CategoryId, Product } from './types';

export type { CategoryId, Product };

export const site = {
  name: 'Mộc Gia',
  title: 'Mộc Gia – Nội Thất Hiện Đại & Tinh Tế',
  description:
    'Khám phá nội thất gỗ tự nhiên và thiết kế đương đại cho mọi không gian sống. Bàn ăn, sofa, giường ngủ, đèn trang trí và phụ kiện từ Mộc Gia.',
  hashtag: '#MocGiaHome',
  email: 'lienhe@mocgia.vn',
};

export const nav = [
  { label: 'Trang chủ', href: '/' },
  { label: 'Sản phẩm', href: '/shop' },
  { label: 'Giới thiệu', href: '/about' },
  { label: 'Liên hệ', href: '/contact' },
];

export const heroImage = hero;
export const pageBannerImage = pageBanner;

export const categories = [
  { label: 'Phòng ăn', href: '/shop?category=dining', image: rangeDining },
  { label: 'Phòng khách', href: '/shop?category=living', image: rangeLiving },
  { label: 'Phòng ngủ', href: '/shop?category=bedroom', image: rangeBedroom },
];

export const categoryList = [
  { id: 'dining', label: 'Phòng ăn' },
  { id: 'living', label: 'Phòng khách' },
  { id: 'bedroom', label: 'Phòng ngủ' },
  { id: 'lighting', label: 'Đèn trang trí' },
  { id: 'decor', label: 'Đồ trang trí' },
] as const;

export const studioPhotos = [
  { label: 'Ghế ăn An Nhiên', value: '/photos/product-syltherine.webp' },
  { label: 'Ghế cafe Thanh Lịch', value: '/photos/product-leviosa.webp' },
  { label: 'Sofa góc Hoàng Gia', value: '/photos/product-lolito.webp' },
  { label: 'Bộ bàn ghế ban công', value: '/photos/product-respira.webp' },
  { label: 'Đèn ngủ Minh Nguyệt', value: '/photos/product-grifo.webp' },
  { label: 'Cốc gốm thủ công', value: '/photos/product-muggo.webp' },
  { label: 'Bộ giường ngủ Thảo Mộc', value: '/photos/product-pingky.webp' },
  { label: 'Sofa da tối giản', value: '/photos/product-potty.webp' },
  { label: 'Phòng ăn gỗ sồi', value: '/photos/range-dining.webp' },
  { label: 'Sofa vải linen', value: '/photos/range-living.webp' },
  { label: 'Phòng ngủ mây đan', value: '/photos/range-bedroom.webp' },
  { label: 'Bàn ăn gia đình', value: '/photos/room-family-table.webp' },
  { label: 'Ghế thư giãn nhung', value: '/photos/gallery-armchair.webp' },
  { label: 'Ghế đôn gỗ bạch dương', value: '/photos/gallery-stools.webp' },
  { label: 'Giường ngủ bọc nệm', value: '/photos/gallery-bedroom.webp' },
  { label: 'Khung tranh gỗ sồi', value: '/photos/gallery-frame.webp' },
  { label: 'Thanh treo bếp kim loại', value: '/photos/gallery-kitchen.webp' },
  { label: 'Bàn làm việc tối giản', value: '/photos/gallery-desk.webp' },
  { label: 'Đèn thả vải lanh', value: '/photos/gallery-dining.webp' },
  { label: 'Bàn gỗ keo nguyên tấm', value: '/photos/gallery-brick.webp' },
  { label: 'Phòng ngủ yên bình', value: '/photos/room-inner-peace.webp' },
  { label: 'Băng ghế cuối giường', value: '/photos/room-soft-retreat.webp' },
  { label: 'Tủ kệ phòng ăn sáng', value: '/photos/room-bright-dining.webp' },
];

const sale = (pct: number) => ({ label: `-${pct}%`, tone: 'danger' as const });
const fresh = { label: 'Mới', tone: 'info' as const };

/** Danh mục sản phẩm khởi tạo cho cơ sở dữ liệu Mộc Gia. */
export const seedProducts: Product[] = [
  {
    id: 'ghe-an-an-nhien',
    name: 'An Nhiên',
    description: 'Ghế ăn gỗ sồi tự nhiên',
    category: 'dining',
    price: 2_450_000,
    oldPrice: 3_500_000,
    badge: sale(30),
    image: '/photos/product-syltherine.webp',
    stock: 24,
    sku: 'MG-DN-001',
    dimensions: '52 × 48 × 82 cm',
    featured: true,
    createdAt: '2026-11-01T08:00:00.000Z',
  },
  {
    id: 'ghe-cafe-thanh-lich',
    name: 'Thanh Lịch',
    description: 'Ghế tựa lưng uốn cong tối giản',
    category: 'dining',
    price: 2_190_000,
    image: '/photos/product-leviosa.webp',
    stock: 18,
    sku: 'MG-DN-002',
    dimensions: '50 × 46 × 78 cm',
    featured: true,
    createdAt: '2026-11-02T08:00:00.000Z',
  },
  {
    id: 'sofa-hoang-gia',
    name: 'Hoàng Gia',
    description: 'Sofa băng lớn bọc nỉ cao cấp',
    category: 'living',
    price: 12_900_000,
    oldPrice: 18_500_000,
    badge: sale(30),
    image: '/photos/product-lolito.webp',
    stock: 7,
    sku: 'MG-LV-003',
    dimensions: '220 × 92 × 80 cm',
    featured: true,
    createdAt: '2026-11-03T08:00:00.000Z',
  },
  {
    id: 'ban-bar-hoa-gio',
    name: 'Hòa Gió',
    description: 'Bộ bàn ghế bar ban công ngoài trời',
    category: 'living',
    price: 3_850_000,
    badge: fresh,
    image: '/photos/product-respira.webp',
    stock: 12,
    sku: 'MG-LV-004',
    dimensions: '120 × 60 × 105 cm',
    featured: true,
    createdAt: '2026-11-04T08:00:00.000Z',
  },
  {
    id: 'den-ngu-minh-nguyet',
    name: 'Minh Nguyệt',
    description: 'Đèn ngủ để bàn ánh sáng ấm',
    category: 'lighting',
    price: 1_450_000,
    image: '/photos/product-grifo.webp',
    stock: 30,
    sku: 'MG-LT-005',
    dimensions: '26 × 26 × 45 cm',
    featured: true,
    createdAt: '2026-11-05T08:00:00.000Z',
  },
  {
    id: 'sofa-moc-mien',
    name: 'Mộc Miên',
    description: 'Sofa đôi nhỏ gọn phong cách Bắc Âu',
    category: 'living',
    price: 6_900_000,
    badge: fresh,
    image: '/photos/product-muggo.webp',
    stock: 9,
    sku: 'MG-LV-006',
    dimensions: '165 × 82 × 78 cm',
    featured: true,
    createdAt: '2026-11-06T08:00:00.000Z',
  },
  {
    id: 'giuong-thao-moc',
    name: 'Thảo Mộc',
    description: 'Bộ giường ngủ gỗ tần bì hiện đại',
    category: 'bedroom',
    price: 11_500_000,
    oldPrice: 16_500_000,
    badge: sale(30),
    image: '/photos/product-pingky.webp',
    stock: 5,
    sku: 'MG-BD-007',
    dimensions: '200 × 180 × 100 cm',
    featured: true,
    createdAt: '2026-11-07T08:00:00.000Z',
  },
  {
    id: 'sofa-da-tram-huong',
    name: 'Trầm Hương',
    description: 'Sofa da bò nâu cognac sang trọng',
    category: 'living',
    price: 16_800_000,
    badge: fresh,
    image: '/photos/product-potty.webp',
    stock: 4,
    sku: 'MG-LV-008',
    dimensions: '230 × 95 × 82 cm',
    featured: true,
    createdAt: '2026-11-08T08:00:00.000Z',
  },
  {
    id: 'bo-ban-an-bac-au',
    name: 'Bắc Âu',
    description: 'Bộ bàn ăn 6 ghế gỗ sồi trắng',
    category: 'dining',
    price: 14_200_000,
    oldPrice: 17_800_000,
    badge: sale(20),
    image: '/photos/range-dining.webp',
    stock: 6,
    sku: 'MG-DN-009',
    dimensions: '180 × 90 × 75 cm',
    createdAt: '2026-11-09T08:00:00.000Z',
  },
  {
    id: 'sofa-linen-binh-yen',
    name: 'Bình Yên',
    description: 'Sofa 2 chỗ bọc vải linen thoáng mát',
    category: 'living',
    price: 8_400_000,
    image: '/photos/range-living.webp',
    stock: 11,
    sku: 'MG-LV-010',
    dimensions: '170 × 85 × 78 cm',
    createdAt: '2026-11-10T08:00:00.000Z',
  },
  {
    id: 'bo-phong-ngu-may-dan',
    name: 'Mây Tre',
    description: 'Tủ đầu giường & giường mây đan tự nhiên',
    category: 'bedroom',
    price: 7_600_000,
    badge: fresh,
    image: '/photos/range-bedroom.webp',
    stock: 8,
    sku: 'MG-BD-011',
    dimensions: '200 × 160 × 95 cm',
    createdAt: '2026-11-11T08:00:00.000Z',
  },
  {
    id: 'ban-an-sum-vay',
    name: 'Sum Vầy',
    description: 'Bàn ăn gia đình mặt gỗ nguyên khối',
    category: 'dining',
    price: 9_800_000,
    image: '/photos/room-family-table.webp',
    stock: 10,
    sku: 'MG-DN-012',
    dimensions: '200 × 95 × 75 cm',
    createdAt: '2026-11-12T08:00:00.000Z',
  },
  {
    id: 'ghe-thu-gian-hoang-kim',
    name: 'Hoàng Kim',
    description: 'Ghế armchair bọc nhung vàng mù tạt',
    category: 'living',
    price: 4_650_000,
    oldPrice: 5_800_000,
    badge: sale(20),
    image: '/photos/gallery-armchair.webp',
    stock: 14,
    sku: 'MG-LV-013',
    dimensions: '78 × 75 × 84 cm',
    createdAt: '2026-11-13T08:00:00.000Z',
  },
  {
    id: 'ghe-don-bach-duong',
    name: 'Song Mộc',
    description: 'Bộ 2 ghế đôn gỗ bạch dương xếp gọn',
    category: 'dining',
    price: 1_250_000,
    image: '/photos/gallery-stools.webp',
    stock: 28,
    sku: 'MG-DN-014',
    dimensions: '36 × 36 × 45 cm',
    createdAt: '2026-11-14T08:00:00.000Z',
  },
  {
    id: 'giuong-boc-nem-tinh-van',
    name: 'Tinh Vân',
    description: 'Giường Queen bọc nệm đầu giường êm ái',
    category: 'bedroom',
    price: 13_500_000,
    badge: fresh,
    image: '/photos/gallery-bedroom.webp',
    stock: 6,
    sku: 'MG-BD-015',
    dimensions: '205 × 165 × 108 cm',
    createdAt: '2026-11-15T08:00:00.000Z',
  },
  {
    id: 'khung-tranh-go-soi',
    name: 'Nét Mộc',
    description: 'Khung tranh gỗ sồi thủ công tối giản',
    category: 'decor',
    price: 420_000,
    oldPrice: 600_000,
    badge: sale(30),
    image: '/photos/gallery-frame.webp',
    stock: 45,
    sku: 'MG-DC-016',
    dimensions: '40 × 3 × 55 cm',
    createdAt: '2026-11-16T08:00:00.000Z',
  },
  {
    id: 'thanh-treo-bep-an-phu',
    name: 'An Phú',
    description: 'Thanh treo phụ kiện bếp thép sơn tĩnh điện',
    category: 'decor',
    price: 580_000,
    image: '/photos/gallery-kitchen.webp',
    stock: 35,
    sku: 'MG-DC-017',
    dimensions: '60 × 8 × 12 cm',
    createdAt: '2026-11-17T08:00:00.000Z',
  },
  {
    id: 'ban-lam-viec-tri-thuc',
    name: 'Tri Thức',
    description: 'Bàn làm việc gỗ sồi tích hợp ngăn kéo',
    category: 'living',
    price: 4_250_000,
    badge: fresh,
    image: '/photos/gallery-desk.webp',
    stock: 15,
    sku: 'MG-LV-018',
    dimensions: '120 × 60 × 75 cm',
    createdAt: '2026-11-18T08:00:00.000Z',
  },
  {
    id: 'den-tha-vai-lanh',
    name: 'Ánh Dương',
    description: 'Đèn thả trần chao vải lanh tự nhiên',
    category: 'lighting',
    price: 1_890_000,
    image: '/photos/gallery-dining.webp',
    stock: 20,
    sku: 'MG-LT-019',
    dimensions: '45 × 45 × 35 cm',
    createdAt: '2026-11-19T08:00:00.000Z',
  },
  {
    id: 'ban-an-moc-ban',
    name: 'Mộc Bản',
    description: 'Bàn ăn gỗ keo tràm nguyên tấm mộc mạc',
    category: 'dining',
    price: 7_900_000,
    image: '/photos/gallery-brick.webp',
    stock: 9,
    sku: 'MG-DN-020',
    dimensions: '180 × 85 × 75 cm',
    createdAt: '2026-11-20T08:00:00.000Z',
  },
  {
    id: 'giuong-thu-gian-may-trang',
    name: 'Mây Trắng',
    description: 'Giường daybed phòng ngủ phong cách Nhật',
    category: 'bedroom',
    price: 5_400_000,
    oldPrice: 6_750_000,
    badge: sale(20),
    image: '/photos/room-inner-peace.webp',
    stock: 8,
    sku: 'MG-BD-021',
    dimensions: '195 × 95 × 72 cm',
    createdAt: '2026-11-21T08:00:00.000Z',
  },
  {
    id: 'bang-ghe-cuoi-giuong',
    name: 'Dịu Êm',
    description: 'Băng ghế bọc nệm cuối giường sang trọng',
    category: 'bedroom',
    price: 2_850_000,
    image: '/photos/room-soft-retreat.webp',
    stock: 13,
    sku: 'MG-BD-022',
    dimensions: '140 × 45 × 46 cm',
    createdAt: '2026-11-22T08:00:00.000Z',
  },
  {
    id: 'tu-ngan-keo-ban-mai',
    name: 'Ban Mai',
    description: 'Tủ 3 ngăn kéo gỗ tần bì sơn mờ',
    category: 'bedroom',
    price: 3_950_000,
    badge: fresh,
    image: '/photos/room-bright-dining.webp',
    stock: 11,
    sku: 'MG-BD-023',
    dimensions: '90 × 45 × 82 cm',
    createdAt: '2026-11-23T08:00:00.000Z',
  },
  {
    id: 'den-ban-dong-thau',
    name: 'Hoàng Hôn',
    description: 'Đèn bàn chân đồng thau cổ điển',
    category: 'lighting',
    price: 1_150_000,
    oldPrice: 1_450_000,
    badge: sale(20),
    image: '/photos/product-grifo.webp',
    stock: 16,
    sku: 'MG-LT-024',
    dimensions: '24 × 24 × 42 cm',
    createdAt: '2026-11-24T08:00:00.000Z',
  },
];

export const products = seedProducts;

/** Số sản phẩm hiển thị trên trang chủ. */
export const productsPerPage = 8;

export const rooms = [
  { room: 'Phòng ngủ', title: 'Chốn Bình Yên', href: '/shop?category=bedroom', image: roomInnerPeace },
  { room: 'Phòng ăn', title: 'Ban Mai Rạng Rỡ', href: '/shop?category=dining', image: roomBrightDining },
  { room: 'Phòng ngủ', title: 'Góc Nghỉ Dịu Êm', href: '/shop?category=bedroom', image: roomSoftRetreat },
  { room: 'Phòng ăn', title: 'Bữa Cơm Gia Đình', href: '/shop?category=dining', image: roomFamilyTable },
];

/**
 * #MocGiaHome collage: giữ nguyên bố cục tự do từ màn hình xl trở lên, dạng masonry ở màn hình nhỏ.
 */
export const gallery = [
  { image: roomBrightDining, alt: 'Kệ gỗ trang trí cây xanh và sách', box: [-196, 59, 274, 382] },
  { image: galleryArmchair, alt: 'Ghế thư giãn màu vàng mù tạt cổ điển', box: [-196, 458, 381, 323] },
  { image: galleryDesk, alt: 'Góc làm việc tối giản với bàn gỗ tự nhiên', box: [94, 130, 451, 312] },
  { image: galleryStools, alt: 'Cặp ghế đôn gỗ tự nhiên và bình hoa gốm', box: [201, 458, 344, 242] },
  { image: galleryDining, alt: 'Không gian phòng ăn ấm cúng dưới ánh đèn thả', box: [561, 215, 295, 392] },
  { image: galleryBedroom, alt: 'Phòng ngủ thanh lịch với băng ghế cuối giường', box: [872, 158, 290, 348] },
  { image: galleryFrame, alt: 'Khung tranh gỗ sồi và bình hoa lá khô', box: [872, 522, 178, 242] },
  { image: galleryKitchen, alt: 'Góc bếp gọn gàng với thanh treo kim loại', box: [1066, 522, 258, 196] },
  { image: galleryBrick, alt: 'Bàn ăn ngập nắng bên tường gạch mộc', box: [1177, 73, 425, 433] },
];

export const footer = {
  address: ['Số 128 Nguyễn Thị Minh Khai, Phường 6,', 'Quận 3, TP. Hồ Chí Minh, Việt Nam'],
  columns: [
    {
      title: 'Liên kết',
      links: [
        { label: 'Trang chủ', href: '/' },
        { label: 'Sản phẩm', href: '/shop' },
        { label: 'Giới thiệu', href: '/about' },
        { label: 'Liên hệ', href: '/contact' },
      ],
    },
    {
      title: 'Hỗ trợ',
      links: [
        { label: 'Giỏ hàng', href: '/cart' },
        { label: 'Thanh toán', href: '/checkout' },
        { label: 'Tài khoản của tôi', href: '/account' },
        { label: 'Chính sách bảo mật', href: '/privacy' },
      ],
    },
  ],
};

export const features = [
  { icon: 'trophy', title: 'Chất lượng cao', text: 'Chế tác từ gỗ tự nhiên tuyển chọn' },
  { icon: 'warranty', title: 'Bảo hành dài hạn', text: 'Lên đến 24 tháng chính hãng' },
  { icon: 'shipping', title: 'Miễn phí giao hàng', text: 'Từ 500.000 ₫ (dưới: 25.000 ₫)' },
  { icon: 'support', title: 'Hỗ trợ 24 / 7', text: 'Tư vấn tận tâm cùng kiến trúc sư' },
] as const;

export const contact: {
  icon: 'address' | 'phone' | 'email' | 'hours';
  title: string;
  lines: string[];
  href?: (line: string) => string;
}[] = [
  {
    icon: 'address',
    title: 'Showroom',
    lines: ['128 Nguyễn Thị Minh Khai, Quận 3, TP. Hồ Chí Minh', '45 Lý Thường Kiệt, Hoàn Kiếm, Hà Nội'],
  },
  {
    icon: 'phone',
    title: 'Điện thoại',
    lines: ['Di động: +(84) 909 456 789', 'Hotline: 1900 6868'],
    href: (line) => `tel:${line.replace(/[^\d+]/g, '')}`,
  },
  {
    icon: 'email',
    title: 'Email hỗ trợ',
    lines: ['lienhe@mocgia.vn', 'cskh@mocgia.vn'],
    href: (line) => `mailto:${line}`,
  },
  {
    icon: 'hours',
    title: 'Giờ mở cửa',
    lines: ['Thứ 2 – Thứ 6: 08:30 – 21:00', 'Thứ 7 – Chủ nhật: 09:00 – 21:30'],
  },
];
