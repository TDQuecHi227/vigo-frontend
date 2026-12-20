import { CalendarDays, History, MessageCircle, Users, Vote, Wallet } from 'lucide-react';
import type { TripMemberResponse } from '@/features/trip/types/trip.types';
import type { TripActivityLog } from '../types/activityLog.types';
import { activityLogActor, activityLogCategory, activityLogTime, activityLogTitle, groupActivityLogs } from '../utils/activityLogPresentation';

const icons = { itinerary: CalendarDays, comment: MessageCircle, vote: Vote, member: Users, finance: Wallet, other: History };

export function ActivityLogTimeline({ logs, userId, members }: { logs: TripActivityLog[]; userId?: string; members: TripMemberResponse[] }) {
  return (
    <div className="space-y-6">
      {groupActivityLogs(logs).map((group) => (
        <section key={group.key} aria-label={group.label}>
          <h3 className="mb-4 rounded-lg bg-surface px-3 py-2 text-xs font-bold text-ink-secondary">{group.label}</h3>
          <ol aria-label={`Nhật ký ngày ${group.label}`} className="space-y-0">
            {group.logs.map((log) => {
              const category = activityLogCategory(log);
              const Icon = icons[category.key];
              const dateValid = Number.isFinite(Date.parse(log.createdAt));
              return (
                <li key={log.id} className="relative flex gap-3 pb-5 last:pb-0 sm:gap-4">
                  <span aria-hidden="true" className="absolute bottom-0 left-5 top-10 w-px bg-border-default" />
                  <span className="relative z-10 grid size-10 shrink-0 place-items-center rounded-xl border border-secondary bg-secondary-soft text-ink-primary"><Icon size={18} aria-hidden="true" /></span>
                  <article className="min-w-0 flex-1 rounded-xl border border-border-default bg-white p-3 sm:p-4">
                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                      <p className="text-[11px] font-bold uppercase tracking-wide text-ink-primary">{category.label}</p>
                      <time dateTime={dateValid ? log.createdAt : undefined} className="text-xs text-ink-secondary">{activityLogTime(log.createdAt)}</time>
                    </div>
                    <h4 className="mt-1.5 break-words text-sm font-bold text-ink-primary">{activityLogTitle(log)}</h4>
                    <p className="mt-1 break-words text-xs font-semibold text-ink-secondary">{activityLogActor(log.actorId, userId, members)}</p>
                    {log.description && <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-ink-primary">{log.description}</p>}
                  </article>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}
