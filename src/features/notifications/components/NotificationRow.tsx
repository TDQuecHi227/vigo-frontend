import { Bell, CalendarDays, Check, ChevronRight, Flag, MessageCircle, Users, Vote, Wallet } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import type { UserNotification } from '../types/notification.types';
import { notificationLabel, notificationTime, notificationTripLink } from '../utils/notificationPresentation';

const icons = { COMMENT_ADDED: MessageCircle, VOTE_RESULT: Vote, INVITATION_RECEIVED: Users, MEMBER_JOINED: Users, ITINERARY_CHANGED: CalendarDays, EXPENSE_ADDED: Wallet, FINANCE_UPDATED: Wallet, REPORT_UPDATED: Flag };

export function NotificationRow({ notification, busy, marking, onMarkRead }: {
  notification: UserNotification; busy: boolean; marking: boolean; onMarkRead: (id: string) => void;
}) {
  const Icon = Object.hasOwn(icons, notification.type) ? icons[notification.type as keyof typeof icons] : Bell;
  const href = notificationTripLink(notification);
  const label = notificationLabel(notification.type);
  const dateValid = Number.isFinite(Date.parse(notification.createdAt));

  return (
    <li className={`relative flex gap-3 border-b border-border-default px-4 py-5 last:border-0 sm:gap-4 sm:px-6 ${notification.read ? 'bg-white' : 'bg-surface/60'}`}>
      <span className={`mt-0.5 grid size-10 shrink-0 place-items-center rounded-xl ${notification.read ? 'bg-surface text-ink-secondary' : 'bg-secondary-soft text-ink-primary'}`}><Icon size={19} aria-hidden="true" /></span>
      <article className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1"><h2 className="text-xs font-bold text-ink-primary">{label}</h2>{!notification.read && <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-ink-primary"><span className="size-1.5 rounded-full bg-primary" />Chưa đọc</span>}</div>
        <p className={`mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-ink-primary ${notification.read ? '' : 'font-semibold'}`}>{notification.message || 'Bạn có một cập nhật mới.'}</p>
        <time dateTime={dateValid ? notification.createdAt : undefined} className="mt-1 block text-xs leading-6 text-ink-secondary">{notificationTime(notification.createdAt)}</time>
        <div className="mt-3 flex flex-wrap items-center gap-2 sm:gap-3">
          {href && <Link to={href} onClick={() => { if (!notification.read && !busy) onMarkRead(notification.id); }} className="inline-flex min-h-10 items-center gap-1 rounded-lg px-2 text-xs font-bold text-ink-primary hover:bg-secondary-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary" aria-label={`Mở chuyến đi: ${label}`}>Mở chuyến đi<ChevronRight size={14} aria-hidden="true" /></Link>}
          {!notification.read ? <Button variant="ghost" size="sm" className="min-h-10" disabled={busy} isLoading={marking} leftIcon={<Check size={14} aria-hidden="true" />} onClick={() => onMarkRead(notification.id)}>Đánh dấu đã đọc</Button>
            : <span className="inline-flex min-h-10 items-center gap-1 text-xs text-ink-secondary"><Check size={14} aria-hidden="true" />Đã đọc</span>}
        </div>
      </article>
    </li>
  );
}
