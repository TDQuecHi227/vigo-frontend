import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

function LegalShell({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  return (
    <article className="max-w-3xl mx-auto px-4 py-10 sm:py-14 text-left">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 min-h-[44px] text-sm font-bold text-ink-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 rounded-md"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Về trang chủ
      </Link>
      <h1 className="mt-4 text-3xl sm:text-4xl font-extrabold tracking-tight text-ink-primary text-balance">{title}</h1>
      <p className="mt-2 text-sm text-ink-secondary">Cập nhật lần cuối: {updated}</p>
      <div className="mt-8 space-y-8 text-ink-primary/90 leading-relaxed">{children}</div>
    </article>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="text-xl font-bold text-ink-primary">{title}</h2>
      <div className="space-y-2 text-sm sm:text-base">{children}</div>
    </section>
  );
}

export function TermsPage() {
  return (
    <LegalShell title="Điều khoản dịch vụ" updated="02/12/2026">
      <Section title="1. Phạm vi sử dụng">
        <p>
          ViGo là công cụ giúp nhóm bạn bè, gia đình lập kế hoạch du lịch chung. Khi tạo tài khoản và sử dụng dịch vụ,
          bạn đồng ý với các điều khoản dưới đây.
        </p>
      </Section>
      <Section title="2. Tài khoản người dùng">
        <p>
          Bạn chịu trách nhiệm bảo mật thông tin đăng nhập và các hoạt động diễn ra trong tài khoản của mình. Vui lòng
          cung cấp thông tin chính xác khi đăng ký.
        </p>
      </Section>
      <Section title="3. Nội dung do bạn tạo">
        <p>
          Lịch trình, bình chọn, ghi chú và chi phí bạn nhập vào chuyến đi là nội dung của bạn. Chỉ các thành viên được
          mời vào chuyến đi mới có thể xem và chỉnh sửa nội dung đó.
        </p>
      </Section>
      <Section title="4. Chia sẻ chi phí">
        <p>
          Chức năng quyết toán chỉ hỗ trợ tính toán và ghi nhận khoản chi giữa các thành viên. ViGo không xử lý giao
          dịch thanh toán thay cho nhóm.
        </p>
      </Section>
      <Section title="5. Thay đổi điều khoản">
        <p>
          Sản phẩm đang trong giai đoạn phát triển, điều khoản có thể được cập nhật. Chúng tôi sẽ đăng thông báo trên
          trang này khi có thay đổi.
        </p>
      </Section>
    </LegalShell>
  );
}

export function PrivacyPage() {
  return (
    <LegalShell title="Chính sách bảo mật" updated="02/12/2026">
      <Section title="1. Thông tin chúng tôi thu thập">
        <p>
          Gồm tên hiển thị, email, ảnh đại diện (nếu đăng nhập bằng Google) và các dữ liệu chuyến đi bạn tạo như lịch
          trình, địa điểm, bình chọn và khoản chi.
        </p>
      </Section>
      <Section title="2. Mục đích sử dụng">
        <p>
          Dữ liệu chỉ được dùng để vận hành các chức năng của ViGo: xác thực tài khoản, đồng bộ lịch trình giữa các
          thành viên, hiển thị bản đồ và tính toán chia tiền.
        </p>
      </Section>
      <Section title="3. Chia sẻ dữ liệu">
        <p>
          Nội dung chuyến đi chỉ hiển thị với các thành viên trong chuyến đi đó. Chúng tôi không bán thông tin cá nhân
          của bạn cho bên thứ ba.
        </p>
      </Section>
      <Section title="4. Quyền của bạn">
        <p>
          Bạn có thể chỉnh sửa thông tin cá nhân trong trang hồ sơ hoặc liên hệ với chúng tôi qua trang Hỗ trợ để yêu cầu
          xóa tài khoản và dữ liệu liên quan.
        </p>
      </Section>
    </LegalShell>
  );
}

const FAQ = [
  {
    q: 'Làm sao để mời bạn bè vào chuyến đi?',
    a: 'Trong chuyến đi, mở mục thành viên và gửi liên kết mời. Người nhận mở liên kết và đăng nhập để tham gia.',
  },
  {
    q: 'Tôi quên mật khẩu thì sao?',
    a: 'Chọn "Quên mật khẩu" ở màn hình đăng nhập, nhập email và làm theo mã xác nhận được gửi đến hộp thư của bạn.',
  },
  {
    q: 'ViGo có thu phí không?',
    a: 'Hiện tại bạn có thể tạo chuyến đi và lập kế hoạch cùng nhóm mà không mất phí.',
  },
];

export function SupportPage() {
  return (
    <LegalShell title="Hỗ trợ khách hàng" updated="02/12/2026">
      <Section title="Câu hỏi thường gặp">
        <dl className="space-y-4">
          {FAQ.map((item) => (
            <div key={item.q}>
              <dt className="font-bold text-slate-900">{item.q}</dt>
              <dd className="text-slate-700">{item.a}</dd>
            </div>
          ))}
        </dl>
      </Section>
      <Section title="Cần thêm trợ giúp?">
        <p>
          Bạn có thể gửi phản hồi hoặc báo lỗi qua email{' '}
          <a
            href="mailto:support@vigo.vn"
            className="font-bold text-[#1F5E62] underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F5E62] rounded-sm"
          >
            support@vigo.vn
          </a>
          . Chúng tôi sẽ phản hồi trong thời gian sớm nhất.
        </p>
      </Section>
    </LegalShell>
  );
}

