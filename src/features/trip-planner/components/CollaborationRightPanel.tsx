import React, { useState } from 'react';
import {
  Map as MapIcon,
  Vote,
  Download,
  Layers,
} from 'lucide-react';
import type { ItineraryDay, VotingCardData } from '../types/planner.types';
import { SmartDropzone } from './SmartDropzone';
import { VotingCard } from './VotingCard';
import { InteractiveMapPreview } from './InteractiveMapPreview';

interface CollaborationRightPanelProps {
  currentDay?: ItineraryDay;
  votingCards: VotingCardData[];
  onCommitVotingCard?: (card: VotingCardData) => void;
  onOpenCreatePoll?: () => void;
  onDropPlace?: (placeData: any) => void;
}

export const CollaborationRightPanel: React.FC<CollaborationRightPanelProps> = ({
  currentDay,
  votingCards,
  onCommitVotingCard,
  onOpenCreatePoll,
  onDropPlace,
}) => {
  const [activeTab, setActiveTab] = useState<'poll' | 'map'>('poll');

  return (
    <section className="col-span-12 lg:col-span-4 xl:col-span-5 bg-[#F8FAFC] flex flex-col h-full overflow-hidden relative border-t lg:border-t-0 select-none">
      {/* Top Header Bar with Segmented Control & Tools */}
      <div className="h-14 px-3 bg-white border-b border-slate-200 flex items-center justify-between shrink-0 shadow-[0_1px_2px_rgba(0,0,0,0.02)] z-20">
        {/* Segmented Control Pill */}
        <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-xl w-full max-w-[270px]">
          <button
            onClick={() => setActiveTab('poll')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[12px] font-bold transition-all ${
              activeTab === 'poll'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-500 hover:text-slate-800 font-medium'
            }`}
          >
            <Vote className="h-4 w-4 text-[#FF6500]" />
            <span>Thảo luận ({votingCards.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('map')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[12px] transition-all ${
              activeTab === 'map'
                ? 'bg-white text-slate-900 font-bold shadow-sm'
                : 'text-slate-500 hover:text-slate-800 font-medium'
            }`}
          >
            <MapIcon className="h-4 w-4 text-slate-600" />
            <span>Bản đồ</span>
          </button>
        </div>

        {/* Action Pills */}
        <div className="flex items-center gap-1.5">
          <button
            className="flex items-center gap-1 text-[11px] font-bold text-slate-700 bg-white border border-slate-200 shadow-xs hover:bg-slate-50 px-2.5 py-1.5 rounded-full transition-colors"
            title="Xuất lịch trình & Bản đồ"
          >
            <Download className="h-3.5 w-3.5 text-orange-600" />
            <span>Xuất file</span>
          </button>
          <button
            className="w-8 h-8 flex items-center justify-center text-slate-500 hover:text-slate-800 bg-white border border-slate-200 rounded-full hover:bg-slate-50 shadow-xs transition-colors"
            title="Lớp bản đồ"
          >
            <Layers className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Tab Content: Voting / Discussion */}
      {activeTab === 'poll' && (
        <div className="flex-1 overflow-y-auto no-scrollbar p-4 space-y-4">
          {/* Smart Dropzone */}
          <SmartDropzone
            onOpenCreatePoll={onOpenCreatePoll}
            onDropPlace={onDropPlace}
          />

          {/* Active Polls Header */}
          <div className="flex items-center justify-between pt-1">
            <span className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
              Cuộc bình chọn đang mở ({votingCards.length})
            </span>
            <span className="flex items-center gap-1.5 text-[11px] font-semibold text-[#FF6500]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#FF6500] animate-pulse" />
              Thời gian thực
            </span>
          </div>

          {/* Active Vote Cards Stream */}
          <div className="space-y-3.5">
            {votingCards.map((card) => (
              <VotingCard
                key={card.id}
                card={card}
                onCommitToItinerary={onCommitVotingCard}
              />
            ))}
          </div>
        </div>
      )}

      {/* Tab Content: Map Canvas */}
      {activeTab === 'map' && (
        <div className="flex-1 flex flex-col h-[calc(100%-3.5rem)]">
          <InteractiveMapPreview currentDay={currentDay} />
        </div>
      )}
    </section>
  );
};
