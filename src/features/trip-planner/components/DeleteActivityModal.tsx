import React, { useState, useEffect } from 'react';
import { toast } from 'sonner';
import {
  AlertTriangle,
  Clock,
  MapPin,
  Loader2,
  Vote,
  MessageSquare,
} from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { itineraryApi } from '../api/itineraryApi';
import type {
  ItineraryItemResponse,
  ItemDeletionPreviewResponse,
} from '../types/planner.types';

interface DeleteActivityModalProps {
  isOpen: boolean;
  onClose: () => void;
  tripId: string;
  item: ItineraryItemResponse | null;
  onSuccess: (deletedItemId: string) => void;
}

export const DeleteActivityModal: React.FC<DeleteActivityModalProps> = ({
  isOpen,
  onClose,
  tripId,
  item,
  onSuccess,
}) => {
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);
  const [previewData, setPreviewData] = useState<ItemDeletionPreviewResponse | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let active = true;
    const targetId = item?.id;

    if (!isOpen || !tripId || !targetId) {
      void Promise.resolve().then(() => {
        if (active) {
          setPreviewData(null);
          setPreviewError(null);
          setIsLoadingPreview(false);
          setIsDeleting(false);
        }
      });
      return () => {
        active = false;
      };
    }

    void Promise.resolve()
      .then(() => {
        if (active) {
          setPreviewData(null);
          setPreviewError(null);
          setIsDeleting(false);
          setIsLoadingPreview(true);
        }
        return itineraryApi.previewDeleteItem(tripId, targetId);
      })
      .then((res) => {
        if (active) {
          setPreviewData(res);
        }
      })
      .catch((err: unknown) => {
        if (!active) return;
        console.error('Failed to load deletion preview:', err);
        const axiosError = err as { response?: { status?: number; data?: { message?: string } } };
        if (axiosError?.response?.status === 404) {
          setPreviewError('Hoạt động này không tồn tại hoặc đã bị xóa trước đó.');
        } else {
          setPreviewError(
            axiosError?.response?.data?.message ||
            'Không thể tải thông tin ảnh hưởng trước khi xóa. Vui lòng thử lại.'
          );
        }
      })
      .finally(() => {
        if (active) {
          setIsLoadingPreview(false);
        }
      });

    return () => {
      active = false;
    };
  }, [isOpen, tripId, item?.id, retryKey]);

  const handleConfirmDelete = async () => {
    if (!item?.id) return;

    if (!previewData?.previewToken) {
      toast.error('Chưa có mã xác nhận xóa. Vui lòng thử lại.');
      return;
    }

    try {
      setIsDeleting(true);
      await itineraryApi.deleteItem(tripId, item.id, previewData.previewToken);
      toast.success('Đã xóa hoạt động khỏi lịch trình');
      onSuccess(item.id);
      onClose();
    } catch (err: unknown) {
      console.error('Failed to delete itinerary item:', err);
      const axiosError = err as {
        response?: {
          status?: number;
          data?: { code?: string; message?: string };
        };
      };

      const errorCode = axiosError?.response?.data?.code || '';
      const errorMessage = axiosError?.response?.data?.message || '';

      if (
        axiosError?.response?.status === 409 ||
        errorCode === 'PREVIEW_STALE' ||
        errorMessage.includes('PREVIEW_STALE')
      ) {
        toast.error('Dữ liệu đã thay đổi trong khi chờ xác nhận. Đang cập nhật lại...');
        setRetryKey((k) => k + 1);
      } else {
        toast.error(errorMessage || 'Không thể xóa hoạt động. Vui lòng thử lại sau.');
      }
    } finally {
      setIsDeleting(false);
    }
  };

  const hasImpacts =
    previewData &&
    (previewData.voteCount > 0 || previewData.commentCount > 0);

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        if (!isDeleting) {
          onClose();
        }
      }}
      title="Xác nhận xóa hoạt động"
      description="Xem lại chi tiết hoạt động trước khi xóa vĩnh viễn khỏi lịch trình."
      maxWidth="md"
    >
      <div className="space-y-4 pt-1 text-left">
        {/* Loading Preview State */}
        {isLoadingPreview && (
          <div className="py-8 flex flex-col items-center justify-center gap-3 text-slate-500">
            <Loader2 className="h-7 w-7 animate-spin text-ink-primary" />
            <span className="text-xs font-medium">
              Đang kiểm tra dữ liệu hoạt động và bình chọn liên quan...
            </span>
          </div>
        )}

        {/* Error State */}
        {!isLoadingPreview && previewError && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs space-y-2">
            <div className="flex items-center gap-2 font-bold text-rose-800">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>Không thể kiểm tra ảnh hưởng</span>
            </div>
            <p className="leading-relaxed">{previewError}</p>
            <div className="pt-2 flex justify-end gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => onClose()}
                disabled={isDeleting}
              >
                Đóng
              </Button>
              <Button
                variant="cta"
                size="sm"
                onClick={() => setRetryKey((k) => k + 1)}
                disabled={isDeleting}
              >
                Thử lại
              </Button>
            </div>
          </div>
        )}

        {/* Content State */}
        {!isLoadingPreview && !previewError && item && (
          <>
            {/* Item Summary Card */}
            <div className="bg-slate-50 border border-slate-200/90 rounded-xl p-3.5 space-y-2">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <h4 className="text-sm font-bold text-slate-900 leading-snug">
                    {item.title}
                  </h4>
                  <div className="flex items-center gap-2 text-xs text-slate-500 flex-wrap">
                    {item.startTime && (
                      <span className="inline-flex items-center gap-1 font-semibold text-slate-700 bg-white px-2 py-0.5 rounded-md border border-slate-200/70">
                        <Clock className="h-3 w-3 text-slate-400" />
                        <span>
                          {item.startTime}
                          {item.endTime ? ` - ${item.endTime}` : ''}
                        </span>
                      </span>
                    )}
                  </div>
                </div>

                {item.imageUrl && (
                  <div className="w-16 h-12 rounded-lg overflow-hidden shrink-0 border border-slate-200 bg-slate-100">
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
              </div>

              {(item.address || item.note) && (
                <div className="pt-1 text-xs text-slate-500 space-y-0.5">
                  {item.address && (
                    <div className="flex items-center gap-1.5 text-slate-600 line-clamp-1">
                      <MapPin className="h-3 w-3 text-slate-400 shrink-0" />
                      <span>{item.address}</span>
                    </div>
                  )}
                  {item.note && (
                    <p className="italic text-slate-500 line-clamp-2">
                      "{item.note}"
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Warning or Standard Confirm Info */}
            {hasImpacts ? (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200/90 text-amber-900 space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-800">
                  <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
                  <span>Cảnh báo dữ liệu liên kết</span>
                </div>
                <p className="text-xs text-amber-800 leading-relaxed">
                  Hoạt động này hiện có dữ liệu thành viên đóng góp. Khi xóa, toàn bộ dữ liệu sau sẽ bị xóa vĩnh viễn:
                </p>
                <div className="flex items-center gap-3 text-xs font-semibold text-amber-900 pt-0.5">
                  {previewData.voteCount > 0 && (
                    <span className="inline-flex items-center gap-1.5 bg-amber-100/90 px-2.5 py-1 rounded-lg border border-amber-200/60">
                      <Vote className="h-3.5 w-3.5 text-amber-700" />
                      <span>{previewData.voteCount} bình chọn</span>
                    </span>
                  )}
                  {previewData.commentCount > 0 && (
                    <span className="inline-flex items-center gap-1.5 bg-amber-100/90 px-2.5 py-1 rounded-lg border border-amber-200/60">
                      <MessageSquare className="h-3.5 w-3.5 text-amber-700" />
                      <span>{previewData.commentCount} bình luận</span>
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-amber-700">
                  Các khoản chi liên kết (nếu có) vẫn được giữ lại và bỏ liên kết khỏi hoạt động này.
                </p>
              </div>
            ) : (
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 leading-relaxed">
                Bạn có chắc chắn muốn xóa hoạt động này? Lịch trình sẽ được cập nhật đồng bộ cho tất cả thành viên trong chuyến đi.
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
              <Button
                variant="secondary"
                size="md"
                onClick={onClose}
                disabled={isDeleting}
              >
                Hủy
              </Button>
              <Button
                variant="danger"
                size="md"
                onClick={handleConfirmDelete}
                isLoading={isDeleting}
                className="bg-rose-600 hover:bg-rose-700 text-white font-bold"
              >
                Xác nhận
              </Button>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
};
