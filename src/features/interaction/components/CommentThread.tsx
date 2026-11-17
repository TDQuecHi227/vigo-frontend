import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { QueryError, LoadingState } from '@/components/feedback/QueryState';
import { useAuthStore } from '@/features/auth/stores/authStore';
import type { TripMemberResponse } from '@/features/trip/types/trip.types';
import type { Comment } from '../types/interaction.types';
import { commentApi } from '../api/commentApi';
import { useComments, useInteractionMutation } from '../hooks/useInteraction';
import { httpStatus } from '@/lib/apiError';

function CommentRow({ comment, tripId, member }: { comment: Comment; tripId: string; member?: TripMemberResponse }) {
  const [editing, setEditing] = useState(false);
  const [content, setContent] = useState(comment.content);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [editVersion, setEditVersion] = useState(comment.version);
  const own = member?.id === comment.memberId;
  const writable = !!member && member.role !== 'VIEWER';
  const mutation = useInteractionMutation(tripId, (input: { remove: boolean; content: string; version: number }) => input.remove ? commentApi.remove(tripId, comment.id, input.version) : commentApi.update(tripId, comment.id, input.content, input.version), () => { setEditing(false); setConfirmDelete(false); });
  const stale = editVersion !== comment.version || httpStatus(mutation.error) === 409;
  return <article className="rounded-xl border border-border-subtle bg-white p-3">
    <div className="flex items-center gap-2"><span className="grid size-7 shrink-0 place-items-center rounded-full bg-surface-muted text-[10px] font-bold">{comment.displayName?.slice(0, 1) || '?'}</span><span className="min-w-0 flex-1 truncate text-xs font-bold">{comment.displayName || 'Thành viên'}</span><time dateTime={comment.updatedAt} className="text-[10px] text-text-secondary">{new Date(comment.updatedAt).toLocaleString('vi-VN')}</time></div>
    {editing ? <form className="mt-3 space-y-2" onSubmit={(event) => { event.preventDefault(); mutation.mutate({ remove: false, content, version: editVersion }); }}><textarea className="planner-field min-h-20" aria-label="Nội dung chỉnh sửa" required maxLength={2000} value={content} onChange={(e) => setContent(e.target.value)} /><div className="flex gap-2"><Button size="sm" type="submit" disabled={stale || !content.trim()} isLoading={mutation.isPending}>Lưu</Button><Button size="sm" variant="ghost" onClick={() => { setEditing(false); mutation.reset(); }}>Hủy</Button></div></form> : <p className="mt-2 whitespace-pre-wrap break-words text-xs leading-6 text-text-body">{comment.content}</p>}
    {!editing && writable && <div className="mt-2 flex gap-3 text-[11px] text-text-secondary">{own && <button onClick={() => { setEditVersion(comment.version); setContent(comment.content); mutation.reset(); setConfirmDelete(false); setEditing(true); }}>Chỉnh sửa</button>}{(own || member.role === 'ORGANIZER') && <button onClick={() => { setEditVersion(comment.version); mutation.reset(); setConfirmDelete(!confirmDelete); }}>Xóa</button>}</div>}
    {confirmDelete && <div className="mt-3 rounded-lg bg-surface-muted p-3 text-xs"><p>Xóa bình luận này?</p><div className="mt-2 flex gap-2"><Button size="sm" variant="danger" isLoading={mutation.isPending} disabled={stale || !content.trim()} onClick={() => mutation.mutate({ remove: true, content, version: editVersion })}>Xóa</Button><Button size="sm" variant="ghost" onClick={() => { setConfirmDelete(false); mutation.reset(); }}>Hủy</Button></div></div>}
    {(editing || confirmDelete) && stale && <p role="alert" className="mt-2 text-xs leading-6 text-brand-primary-dark">Bình luận đã thay đổi. Hủy thao tác và mở lại để đọc nội dung mới.</p>}
    {mutation.isError && <div className="mt-2"><QueryError error={mutation.error} /></div>}
  </article>;
}
export function CommentThread({ tripId, itemId, member }: { tripId: string; itemId: string; member?: TripMemberResponse }) {
  const [page, setPage] = useState(0);
  const [content, setContent] = useState('');
  const user = useAuthStore((state) => state.user);
  const query = useComments(tripId, itemId, page);
  const create = useInteractionMutation(tripId, (text: string) => commentApi.create(tripId, itemId, text), () => { setContent(''); setPage(0); });
  function submit(event: FormEvent) { event.preventDefault(); create.mutate(content); }
  return <section aria-label="Bình luận hoạt động" className="space-y-3"><h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary">Cùng nhau thảo luận</h3>
    {query.isPending ? <LoadingState /> : query.isError ? <QueryError error={query.error} retry={() => void query.refetch()} /> : <>{query.data.content.map((comment) => <CommentRow key={comment.id} comment={comment} tripId={tripId} member={member} />)}{!query.data.content.length && <p className="rounded-xl bg-white p-4 text-xs text-text-secondary">Chưa có bình luận. Chia sẻ ý tưởng đầu tiên của bạn.</p>}<div className="flex justify-between"><Button size="sm" variant="ghost" disabled={page === 0} onClick={() => setPage(page - 1)}>Trước</Button><span className="self-center text-xs text-text-secondary">Trang {page + 1}</span><Button size="sm" variant="ghost" disabled={page + 1 >= query.data.page.totalPages} onClick={() => setPage(page + 1)}>Tiếp</Button></div></>}
    {member && member.role !== 'VIEWER' && !query.isError && <form onSubmit={submit} className="space-y-2"><label className="sr-only" htmlFor="new-comment">Bình luận của {user?.displayName}</label><textarea id="new-comment" className="planner-field min-h-24 bg-white" placeholder="Chia sẻ ý tưởng của bạn…" required maxLength={2000} value={content} onChange={(e) => setContent(e.target.value)} disabled={create.isPending} /><Button size="sm" type="submit" isLoading={create.isPending} disabled={!content.trim()}>Gửi bình luận</Button>{create.isError && <QueryError error={create.error} />}</form>}
  </section>;
}
