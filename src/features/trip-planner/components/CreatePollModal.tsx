import React, { useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { MapPin } from 'lucide-react';
import type { VotingCardData } from '../types/planner.types';

interface CreatePollModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (card: VotingCardData) => void;
  initialPlaceName?: string;
  initialImageUrl?: string;
  dayLabel?: string;
}

export const CreatePollModal: React.FC<CreatePollModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  initialPlaceName = '',
  initialImageUrl = '',
  dayLabel = 'Thứ Năm, 15/10',
}) => {
  const [placeName, setPlaceName] = useState(initialPlaceName);
  const [note, setNote] = useState('');
  const [startTime, setStartTime] = useState('19:00');
  const [endTime, setEndTime] = useState('21:00');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!placeName.trim()) return;

    const newVoteCard: VotingCardData = {
      id: `vote-${Date.now()}`,
      placeName: placeName.trim(),
      proposerName: 'Bạn (TH)',
      proposedAgo: 'Vừa xong',
      imageUrl:
        initialImageUrl ||
        'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=300&auto=format&fit=crop&q=80',
      status: 'VOTING',
      agreeCount: 1,
      passCount: 0,
      totalMembers: 4,
      voters: [
        { name: 'Bạn (TH)', choice: 'AGREE', color: '#FF6500' },
      ],
      note: note.trim() || 'Đề xuất địa điểm trải nghiệm cùng cả nhóm.',
      targetDayLabel: dayLabel,
      startTime,
      endTime,
    };

    onSubmit(newVoteCard);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Tạo Cuộc Biểu Quyết Mới"
      description="Đề xuất một địa điểm để các thành viên trong nhóm cùng bỏ phiếu đồng thuận."
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4 pt-2 text-left">
        <Input
          label="Tên địa điểm đề xuất"
          placeholder="Ví dụ: Chợ đêm Helio, Cà phê view biển..."
          value={placeName}
          onChange={(e) => setPlaceName(e.target.value)}
          leadingIcon={<MapPin className="h-4 w-4 text-slate-400" />}
          autoFocus
          required
        />

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Khung giờ dự kiến (Bắt đầu)
            </label>
            <input
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Khung giờ dự kiến (Kết thúc)
            </label>
            <input
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5">
            Lý do / Ghi chú đề xuất cho nhóm
          </label>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={2}
            placeholder="Ví dụ: Chỗ này đồ ăn ngon, không gian chill và rất hợp ngắm hoàng hôn..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20 resize-none"
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
          <Button type="button" variant="ghost" size="sm" onClick={onClose}>
            Hủy
          </Button>
          <Button
            type="submit"
            variant="primary"
            size="sm"
            className="rounded-full px-5 font-bold shadow-sm"
          >
            Mở cuộc biểu quyết
          </Button>
        </div>
      </form>
    </Modal>
  );
};
