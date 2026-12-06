import React, { useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { FolderPlus } from 'lucide-react';

interface CreateCustomListModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (title: string) => void;
}

export const CreateCustomListModal: React.FC<CreateCustomListModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
}) => {
  const [title, setTitle] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSubmit(title.trim());
    setTitle('');
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Tạo danh sách mới"
      description="Thêm mục nhỏ mới vào phần Khám phá trên thanh bên để phân loại các địa điểm yêu thích."
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4 pt-2">
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-700">
            Tên danh sách <span className="text-deep-teal">*</span>
          </label>
          <div className="relative">
            <FolderPlus className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
            <Input
              type="text"
              placeholder="VD: Quán ăn phải thử, Điểm chụp ảnh đẹp..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="pl-9 text-sm"
              autoFocus
              required
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
          <Button type="button" variant="ghost" onClick={onClose}>
            Hủy
          </Button>
          <Button type="submit" className="bg-deep-teal hover:bg-deep-teal-hover text-white">
            Tạo danh sách
          </Button>
        </div>
      </form>
    </Modal>
  );
};
