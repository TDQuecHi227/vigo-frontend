import React, { useState } from 'react';
import { MapPin } from 'lucide-react';
import type { DroppedPlaceData } from '../types/vote.types';

interface SmartDropzoneProps {
  onDropPlace?: (placeData: DroppedPlaceData) => void;
  onOpenCreatePoll?: () => void;
}

export const SmartDropzone: React.FC<SmartDropzoneProps> = ({
  onDropPlace,
  onOpenCreatePoll,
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
    <button
      type="button"
      onClick={onOpenCreatePoll}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`w-full px-5 py-6 rounded-2xl border-[1.5px] border-dashed transition-all flex flex-col items-center justify-center text-center group select-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary ${
        isDragOver
          ? 'border-secondary bg-secondary-soft ring-4 ring-secondary/20 scale-[1.01]'
          : 'border-slate-300 bg-slate-50 hover:border-secondary hover:bg-secondary-soft/55'
      }`}
    >
      <div
        className={`w-10 h-10 rounded-full flex items-center justify-center mb-2.5 transition-all pointer-events-none ${
          isDragOver
            ? 'bg-secondary text-white scale-110'
            : 'bg-slate-200/80 text-slate-500 group-hover:bg-secondary group-hover:text-white'
        }`}
      >
        <MapPin className="h-5 w-5" />
      </div>
      <h4 className="text-[13.5px] font-bold text-ink-primary pointer-events-none">
        {isDragOver ? 'Thả địa điểm vào đây' : 'Thêm địa điểm'}
      </h4>
      <p className="text-[12px] text-ink-secondary mt-1 pointer-events-none">
        Nhấn để đề xuất địa điểm hoặc kéo thả vào đây để mở bình chọn nhóm
      </p>
    </button>
  );
};
