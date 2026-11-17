import { Link } from 'react-router-dom';
import { ArrowLeft, CalendarDays, Menu, Settings2, Share2, UsersRound } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { TripResponse, TripMemberResponse } from '@/features/trip/types/trip.types';
import type { ConnectionState } from '@/features/collaboration/api/tripEventsClient';
const connectionText = { connecting: 'Đang kết nối', connected: 'Đã kết nối trực tiếp', reconnecting: 'Đang kết nối lại', forbidden: 'Không còn quyền truy cập', expired: 'Phiên đã hết hạn' };
export function PlannerHeader({ trip, member, members, connection, onMenu, onShare, onMembers, onSettings }: { trip: TripResponse; member?: TripMemberResponse; members: TripMemberResponse[]; connection: ConnectionState; onMenu: () => void; onShare: () => void; onMembers: () => void; onSettings: () => void }) {
  return <header className="flex min-h-[76px] shrink-0 flex-wrap items-center gap-2 border-b border-border-subtle bg-white px-3 py-3 sm:flex-nowrap sm:px-5 sm:py-0">
    <Link to="/home" aria-label="Về trang chủ" className="grid size-10 shrink-0 place-items-center rounded-xl text-text-secondary hover:bg-surface-muted"><ArrowLeft size={18} /></Link>
    <button className="grid size-10 shrink-0 place-items-center rounded-xl hover:bg-surface-muted xl:hidden" onClick={onMenu} aria-label="Mở danh sách ngày"><Menu size={19} /></button>
    <div className="min-w-0 flex-1 basis-[calc(100%-7rem)] sm:basis-auto"><h1 className="truncate text-sm font-extrabold tracking-tight sm:text-base">{trip.name}</h1><div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-text-secondary"><span className="hidden items-center gap-1 sm:flex"><CalendarDays size={12} />{new Date(trip.startDate).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })} – {new Date(trip.endDate).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}</span><span role="status" className={connection === 'connected' ? 'text-brand-primary-dark' : ''}>{connectionText[connection]}</span></div></div>
    <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
    <Button variant="ghost" size="icon" onClick={onMembers} aria-label={`Xem ${members.length} thành viên`} title="Thành viên"><UsersRound size={18} /></Button>
    {member?.role === 'ORGANIZER' && <Button variant="ghost" size="icon" onClick={onSettings} aria-label="Sửa thông tin chuyến đi"><Settings2 size={18} /></Button>}
    {member && member.role !== 'VIEWER' && <Button size="sm" className="shrink-0 rounded-full sm:px-5" onClick={onShare} leftIcon={<Share2 size={15} />}><span className="hidden sm:inline">Chia sẻ</span><span className="sm:hidden">Mời</span></Button>}
    </div>
  </header>;
}
