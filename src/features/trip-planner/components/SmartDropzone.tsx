import React, { useState } from 'react';
import { MapPin } from 'lucide-react';
import type { DroppedPlaceData } from '../types/vote.types';

interface SmartDropzoneProps {
  onDropPlace?: (placeData: DroppedPlaceData) => void;
}

export const SmartDropzone: React.FC<SmartDropzoneProps> = ({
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
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`px-5 py-6 rounded-2xl border-[1.5px] border-dashed transition-all flex flex-col items-center justify-center text-center group select-none ${
        isDragOver
          ? 'border-slate-500 bg-slate-200/70 ring-4 ring-slate-200/60 scale-[1.01]'
          : 'border-slate-300 bg-slate-100/80 hover:border-slate-400'
      }`}
    >
      <div
        className={`w-10 h-10 rounded-full flex items-center justify-center mb-2.5 transition-all pointer-events-none ${
          isDragOver
            ? 'bg-slate-700 text-white scale-110'
            : 'bg-slate-200/90 text-slate-600 group-hover:bg-slate-200 group-hover:text-slate-800'
        }`}
      >
        <MapPin className="h-5 w-5" />
      </div>
      <h4 className="text-[13.5px] font-bold text-slate-900 pointer-events-none">
        {isDragOver ? 'Thả địa điểm vào đây' : 'Thêm địa điểm'}
      </h4>
      <p className="text-[12px] text-slate-500 mt-1 pointer-events-none">
        Kéo thả địa điểm vào đây để tạo cuộc bình chọn nhóm
      </p>
    </div>
  );
};
