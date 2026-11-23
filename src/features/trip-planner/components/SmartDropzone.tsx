import React, { useState } from 'react';
import { Archive, Plus, Sparkles } from 'lucide-react';

interface SmartDropzoneProps {
  onOpenCreatePoll?: () => void;
  onDropPlace?: (placeData: any) => void;
}

export const SmartDropzone: React.FC<SmartDropzoneProps> = ({
  onOpenCreatePoll,
  onDropPlace,
}) => {
  const [isDragOver, setIsDragOver] = useState(false);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    if (!isDragOver) setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);

    try {
      const rawData = e.dataTransfer.getData('application/json');
      if (rawData) {
        const data = JSON.parse(rawData);
        onDropPlace?.(data);
        return;
      }
      const textData = e.dataTransfer.getData('text/plain');
      if (textData) {
        onDropPlace?.({ title: textData, name: textData });
      }
    } catch (err) {
      console.error('Failed to parse dropped place data', err);
    }
  };

  return (
    <div
      onClick={onOpenCreatePoll}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`p-5 rounded-2xl border-2 border-dashed transition-all flex flex-col items-center justify-center text-center cursor-pointer group select-none shadow-sm ${
        isDragOver
          ? 'border-[#FF6500] bg-orange-100/70 ring-4 ring-orange-200/60 scale-[1.02]'
          : 'border-orange-300 bg-orange-50/30 hover:bg-orange-50/70 hover:border-[#FF6500]'
      }`}
    >
      <div
        className={`w-10 h-10 rounded-full flex items-center justify-center mb-2 transition-all ${
          isDragOver
            ? 'bg-[#FF6500] text-white scale-110 animate-bounce'
            : 'bg-orange-100 text-[#FF6500] group-hover:scale-105'
        }`}
      >
        {isDragOver ? <Sparkles className="h-5 w-5" /> : <Archive className="h-5 w-5" />}
      </div>
      <h4 className="text-[13px] font-bold text-slate-800">
        {isDragOver ? 'Thả vào đây để mở vote!' : 'Smart Dropzone'}
      </h4>
      <p className="text-[12px] text-slate-500 max-w-xs mt-0.5">
        {isDragOver
          ? 'Địa điểm này sẽ được tạo thành bình chọn cho nhóm'
          : 'Kéo thả hoặc bấm vào đây để mở cuộc bình chọn địa điểm cho nhóm'}
      </p>
      <div
        className={`mt-2 text-[10px] font-semibold px-2.5 py-0.5 rounded-md flex items-center gap-1 transition-colors ${
          isDragOver
            ? 'text-white bg-[#FF6500]'
            : 'text-orange-800 bg-orange-100/70'
        }`}
      >
        <Plus className="h-3 w-3" />
        <span>Thả để mở vote • Đính kèm 1 ghi chú đề xuất</span>
      </div>
    </div>
  );
};

