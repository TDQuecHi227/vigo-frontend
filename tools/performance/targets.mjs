import { join } from 'node:path';
import { json, output } from './common.mjs';
export function targets() {
  const f = json(join(output, 'fixtures.json'));
  return [
    { id: 'landing', name: 'Trang chủ công khai', path: '/', selector: 'h1' },
    { id: 'login', name: 'Đăng nhập', path: '/login', selector: 'input[type=password]' },
    { id: 'register', name: 'Đăng ký', path: '/register', selector: 'input[type=password]' },
    { id: 'forgot-password', name: 'Quên mật khẩu', path: '/forgot-password/step-1', selector: 'input[type=email]' },
    { id: 'verify-email', name: 'Nhập mã xác minh email', path: '/verify-email', selector: 'input[type=email]' },
    { id: 'terms', name: 'Điều khoản dịch vụ', path: '/terms', selector: 'h1' },
    { id: 'privacy', name: 'Chính sách riêng tư', path: '/privacy', selector: 'h1' },
    { id: 'support', name: 'Hỗ trợ', path: '/support', selector: 'h1' },
    { id: 'templates', name: 'Thư viện lịch trình mẫu (user)', path: '/templates', role: 'organizer', selector: 'h1', critical: '/itinerary-templates' },
    { id: 'template-detail', name: 'Chi tiết lịch trình mẫu có dữ liệu (user)', path: `/templates/${f.template.id}`, role: 'organizer', selector: 'h1', text: f.template.name, critical: `/itinerary-templates/${f.template.id}` },
    { id: 'dashboard', name: 'Dashboard / danh sách chuyến đi', path: '/home', role: 'organizer', selector: '#main-content', critical: '/trips' },
    { id: 'trip-history', name: 'Lịch sử chuyến đi', path: '/trip-history', role: 'organizer', selector: 'h1', critical: '/trips' },
    { id: 'profile', name: 'Hồ sơ / phiên đăng nhập', path: '/profile', role: 'organizer', selector: 'h1', critical: '/users/me' },
    { id: 'notifications', name: 'Hộp thư thông báo', path: '/notifications', role: 'organizer', selector: 'h1,h2', critical: '/notifications' },
    { id: 'trip-planner', name: 'Lịch trình và bản đồ có địa điểm / chi phí', path: `/trips/${f.trip.id}`, role: 'organizer', selector: '[data-day-id]', text: f.trip.name, critical: `/trips/${f.trip.id}/itinerary` },
    { id: 'admin-users', name: 'Admin quản lý tài khoản', path: '/admin/users', role: 'admin', selector: 'h1', critical: '/admin/users' },
    { id: 'admin-templates', name: 'Admin quản lý lịch trình mẫu', path: '/admin/itinerary-templates', role: 'admin', selector: 'h1', critical: '/admin/itinerary-templates' },
    { id: 'admin-reports', name: 'Admin xử lý báo cáo', path: '/admin/reports', role: 'admin', selector: 'h1', critical: '/admin/reports' },
  ];
}

export const exclusions = [
  { path: '/auth/google/callback', reason: 'OAuth callback requires a one-use provider authorization response; not a standalone navigation page.' },
  { path: '/forgot-password/step-2, /reset-password', reason: 'A valid one-use email reset credential is required; excluded from navigation performance rather than auditing an invalid-token error.' },
  { path: '/forgot-password/step-3', reason: 'Completion state after password reset; reset submission is outside this read-only performance run.' },
  { path: '/join-trip, /invitations/:code', reason: 'Invitation-dependent action; no real user is invited or membership changed during the measured navigation.' },
  { path: '/?auth=login, /?auth=register, /admin, /forgot-password', reason: 'Aliases and redirects already represented by canonical destinations.' },
  { path: 'Trip discussion, budget, settlement, album, activity log', reason: 'Same-URL UI states are measured separately as Lighthouse interaction flows, not counted as extra navigation pages.' },
];
