/**
 * @file landingMockData.ts
 * @description Dữ liệu tĩnh phục vụ hiển thị trên Landing Page (Marketing).
 * Sản phẩm đang ở giai đoạn đầu: chỉ mô tả giá trị sản phẩm thực tế, không hiển thị số liệu hay đánh giá giả.
 */

export interface WorkflowStep {
  step: string;
  title: string;
  description: string;
}

export interface BeforeAfterItem {
  topic: string;
  before: string;
  after: string;
}

export interface SampleActivity {
  time: string;
  title: string;
  note: string;
}

export interface DestinationSample {
  id: string;
  name: string;
  tagline: string;
  budgetEstimate: string;
  bestFor: string;
  image: string;
  imageSmall?: string;
  days: SampleActivity[][];
}

export interface TravelerTypeItem {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  points: string[];
  accentBg: string;
  accentText: string;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export const travelerTypes: TravelerTypeItem[] = [
  {
    id: 'solo',
    badge: 'Cá nhân tự túc',
    title: 'Tự xếp lịch gọn gàng, đi thuận đường',
    subtitle: 'Lưu trọn điểm đến yêu thích và lộ trình từng ngày ở một nơi.',
    points: [
      'Sắp xếp hoạt động sáng – trưa – tối theo đúng nhịp đi riêng',
      'Xem thứ tự các điểm dừng trên bản đồ để tránh đi vòng vèo',
      'Lưu giữ album ảnh kỷ niệm gắn gọn theo từng địa điểm đã ghé',
    ],
    accentBg: 'bg-[#F0F4FF]',
    accentText: 'text-[#1E6FD9]',
  },
  {
    id: 'couple-family',
    badge: 'Cặp đôi & Gia đình',
    title: 'Lịch trình nhẹ nhàng, rõ giờ giấc',
    subtitle: 'Mọi ghi chú giờ mở cửa, đặt bàn hay vé tham quan đều sẵn sàng.',
    points: [
      'Dễ dàng kéo thả đổi thứ tự điểm đến khi cả nhà đổi ý',
      'Ghi nhanh các khoản chi chung bằng VND để theo dõi ngân sách',
      'Gửi đường dẫn chỉ xem cho người thân cùng nắm lịch trình',
    ],
    accentBg: 'bg-secondary-soft',
    accentText: 'text-secondary-hover',
  },
  {
    id: 'group',
    badge: 'Nhóm bạn thân',
    title: 'Đi đông đến 15 người vẫn chốt lịch nhanh',
    subtitle: 'Không còn cảnh trôi tin nhắn hay cãi nhau xem tối nay ăn gì.',
    points: [
      'Gom mọi quán ngon vào danh sách chung để cả nhóm bỏ phiếu',
      'Chủ chuyến chọn được ai có quyền sửa lịch và ai chỉ xem',
      'Tự động tính số dư và gợi ý cách chuyển trả ít giao dịch nhất',
    ],
    accentBg: 'bg-[#FFF0EE]',
    accentText: 'text-[#D13B2C]',
  },
];

export const landingFaqs: FaqItem[] = [
  {
    question: 'ViGo có dùng AI để tự tạo lịch trình không?',
    answer:
      'Không. ViGo cung cấp thư viện lịch trình du lịch mẫu được biên soạn và chọn lọc kỹ. Bạn chỉ cần lọc theo điểm đến, số ngày và ngân sách dự kiến rồi sao chép sang chuyến đi riêng để cả nhóm tự do tùy chỉnh.',
  },
  {
    question: 'Một chuyến đi trên ViGo hỗ trợ tối đa bao nhiêu thành viên?',
    answer:
      'Mỗi chuyến đi hỗ trợ tối đa 15 thành viên tham gia cùng lúc. Người tạo chuyến có thể chọn quyền cho từng người: cùng chỉnh sửa lịch trình hoặc chỉ xem để tránh sửa nhầm.',
  },
  {
    question: 'Tôi có cần liên kết tài khoản ngân hàng để chia tiền trên ViGo không?',
    answer:
      'Không cần. ViGo hỗ trợ ghi nhận khoản chi bằng VND, chia đều hoặc theo tỷ lệ rồi gợi ý cách chuyển trả ít giao dịch nhất. Các thành viên tự chuyển tiền ngoài ứng dụng và bấm xác nhận hai chiều trên ViGo.',
  },
  {
    question: 'Tôi có thể tải ảnh lên sau khi chuyến đi đã kết thúc không?',
    answer:
      'Hoàn toàn được. Bạn có thể tải ảnh lên bất kỳ hoạt động nào trong lịch trình ngay cả sau khi đã về nhà; toàn bộ ảnh chỉ hiển thị với thành viên trong chuyến đi.',
  },
  {
    question: 'ViGo có ứng dụng riêng trên điện thoại không?',
    answer:
      'Hiện tại ViGo hoạt động dưới dạng ứng dụng Web, tối ưu cho cả trình duyệt máy tính lẫn điện thoại nên bạn bè chỉ cần mở đường dẫn là dùng được ngay mà không phải tải app.',
  },
];

export const groupWorkflowSteps: WorkflowStep[] = [
  {
    step: 'Bước 1',
    title: 'Mở chuyến mới và gửi link rủ bạn',
    description: 'Đặt tên chuyến đi, chọn ngày khởi hành rồi gửi link vào nhóm chat để mọi người cùng vào chung một trang.',
  },
  {
    step: 'Bước 2',
    title: 'Gom chỗ muốn đi và bỏ phiếu chốt lịch',
    description: 'Ai thấy quán ngon hay góc chụp đẹp cứ thêm vào danh sách, cả nhóm bỏ phiếu trực tiếp để chọn nơi ưng nhất.',
  },
  {
    step: 'Bước 3',
    title: 'Đi theo lộ trình và ghi sổ chi tiêu chung',
    description: 'Mở bản đồ xem thứ tự điểm dừng từng ngày, chi tới đâu ghi tới đó để cuối chuyến chia đều nhẹ nhàng.',
  },
];

export const beforeAfterComparisons: BeforeAfterItem[] = [
  {
    topic: 'Lưu chỗ ăn chơi',
    before: 'Gửi link quán ngon vào nhóm chat, hôm sau kéo lại tìm mỏi mắt không thấy.',
    after: 'Lưu thẳng vào danh sách chung theo chuyến đi, ai mở ra cũng thấy ngay.',
  },
  {
    topic: 'Chốt lịch từng ngày',
    before: 'Mở file Excel rời rạc, người sửa bản này người xem bản kia dễ bị lệch.',
    after: 'Cả nhóm cùng xếp lịch trên một trang, thay đổi xong là ai cũng thấy.',
  },
  {
    topic: 'Sắp xếp đường đi',
    before: 'Tự dò từng điểm trên nhiều tab bản đồ nên dễ chạy vòng vèo mất sức.',
    after: 'Xem thứ tự các điểm theo từng ngày trên bản đồ để đi thuận đường nhất.',
  },
  {
    topic: 'Chia tiền cuối chuyến',
    before: 'Ghi chú tay lộn xộn, về nhà phải ngồi cộng trừ từng khoản khá ngại.',
    after: 'Ghi nhanh vào sổ chung, hệ thống tự tính xem ai gửi lại cho ai bao nhiêu.',
  },
];

export const sampleDestinations: DestinationSample[] = [
  {
    id: 'da-nang-hoi-an',
    name: 'Đà Nẵng & Hội An',
    tagline: '3N2Đ • Biển và phố cổ',
    budgetEstimate: 'Khoảng 3.500.000đ/người',
    bestFor: 'Nhóm bạn, gia đình',
    image:
      'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?w=800&auto=format&fit=crop&q=80',
    days: [
      [
        { time: '08:00', title: 'Tắm biển Mỹ Khê', note: 'Bãi biển cát mịn, sóng nhẹ' },
        { time: '12:00', title: 'Ăn mì Quảng Bà Mua', note: 'Quán lâu năm gần trung tâm' },
        { time: '17:30', title: 'Ngắm hoàng hôn cầu Rồng', note: 'Cuối tuần có phun lửa, nước' },
      ],
      [
        { time: '09:00', title: 'Dạo phố cổ Hội An', note: 'Nên đi sớm để tránh đông' },
        { time: '14:00', title: 'Học làm đèn lồng', note: 'Hoạt động phù hợp cả nhóm' },
        { time: '19:00', title: 'Thả đèn hoa đăng sông Hoài', note: 'Mua vé thuyền tại bến' },
      ],
      [
        { time: '08:30', title: 'Bán đảo Sơn Trà', note: 'Chùa Linh Ứng và đường ven biển' },
        { time: '11:30', title: 'Hải sản bãi Bụt', note: 'Chọn hải sản tươi, hỏi giá trước' },
      ],
    ],
  },
  {
    id: 'ha-long',
    name: 'Vịnh Hạ Long',
    tagline: '3N2Đ • Du thuyền và chèo kayak',
    budgetEstimate: 'Khoảng 4.200.000đ/người',
    bestFor: 'Nhóm bạn, gia đình',
    image:
      'https://images.unsplash.com/photo-1528127269322-539801943592?w=800&auto=format&fit=crop&q=80',
    days: [
      [
        { time: '09:30', title: 'Lên tàu tại cảng Tuần Châu', note: 'Nhận phòng và dùng bữa trưa trên vịnh' },
        { time: '14:30', title: 'Chèo kayak hang Luồn', note: 'Nước êm, dễ chèo cho cả nhóm' },
        { time: '17:30', title: 'Ngắm hoàng hôn trên boong tàu', note: 'Chụp ảnh cùng hội bạn' },
      ],
      [
        { time: '08:00', title: 'Thăm hang Sửng Sốt', note: 'Đi giày thể thao để leo bậc đá' },
        { time: '13:30', title: 'Tắm biển đảo Ti Tốp', note: 'Leo lên đỉnh ngắm toàn cảnh vịnh' },
        { time: '19:00', title: 'Ăn tối hải sản khu Bãi Cháy', note: 'Chọn quán niêm yết giá rõ ràng' },
      ],
      [
        { time: '08:30', title: 'Bảo tàng Quảng Ninh', note: 'Kiến trúc kính đen đặc trưng' },
        { time: '11:30', title: 'Mua chả mực làm quà', note: 'Ghé chợ Hạ Long 1' },
      ],
    ],
  },
  {
    id: 'phu-quoc',
    name: 'Phú Quốc',
    tagline: '3N2Đ • Biển đảo nghỉ dưỡng',
    budgetEstimate: 'Khoảng 5.000.000đ/người',
    bestFor: 'Gia đình, cặp đôi',
    image:
      'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&auto=format&fit=crop&q=80',
    days: [
      [
        { time: '10:00', title: 'Nhận phòng khu Dương Đông', note: 'Gần chợ đêm, dễ di chuyển' },
        { time: '16:00', title: 'Bãi Sao', note: 'Nước trong, cát trắng mịn' },
        { time: '19:30', title: 'Chợ đêm Phú Quốc', note: 'Hải sản nướng và đồ lưu niệm' },
      ],
      [
        { time: '08:30', title: 'Tour 4 đảo phía Nam', note: 'Lặn ngắm san hô' },
        { time: '17:30', title: 'Sunset Sanato', note: 'Điểm ngắm hoàng hôn nổi tiếng' },
      ],
      [
        { time: '09:00', title: 'Vườn tiêu và nhà thùng nước mắm', note: 'Mua đặc sản làm quà' },
        { time: '13:00', title: 'Ra sân bay', note: 'Chừa thời gian trả xe thuê' },
      ],
    ],
  },
  {
    id: 'sa-pa',
    name: 'Sa Pa',
    tagline: '3N2Đ • Săn mây và bản làng',
    budgetEstimate: 'Khoảng 3.200.000đ/người',
    bestFor: 'Nhóm bạn thích thiên nhiên',
    image: '/images/dest-sapa-800.jpg',
    imageSmall: '/images/dest-sapa-400.jpg',
    days: [
      [
        { time: '08:30', title: 'Dạo bản Cát Cát', note: 'Đi bộ nhẹ ngắm suối và thác' },
        { time: '12:00', title: 'Lẩu cá tầm nóng', note: 'Rất hợp tiết trời se lạnh' },
        { time: '16:00', title: 'Cà phê ngắm thung lũng Mường Hoa', note: 'Săn mây cuối chiều' },
      ],
      [
        { time: '07:30', title: 'Cáp treo đỉnh Fansipan', note: 'Mang áo khoác gió giữ ấm' },
        { time: '14:00', title: 'Bản Tả Van & cầu Mây', note: 'Ngắm ruộng bậc thang mùa lúa' },
        { time: '19:00', title: 'Đồ nướng chợ đêm Sa Pa', note: 'Ăn tối quây quần cùng nhóm' },
      ],
      [
        { time: '09:00', title: 'Nhà thờ đá trung tâm', note: 'Chụp ảnh lưu niệm cả nhóm' },
        { time: '11:00', title: 'Mua đặc sản hạt dẻ, thịt trâu gác bếp', note: 'Chuẩn bị lên xe về' },
      ],
    ],
  },
];
