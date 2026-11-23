import React, { useState } from 'react';
import {
  MessageSquare,
  CheckCircle,
  ThumbsUp,
  ThumbsDown,
} from 'lucide-react';
import type { VotingCardData } from '../types/planner.types';

interface VotingCardProps {
  card: VotingCardData;
  onCommitToItinerary?: (card: VotingCardData) => void;
}

export const VotingCard: React.FC<VotingCardProps> = ({ card, onCommitToItinerary }) => {
  const [agreeCount, setAgreeCount] = useState(card.agreeCount);
  const [passCount, setPassCount] = useState(card.passCount);
  const [userChoice, setUserChoice] = useState<'AGREE' | 'PASS' | null>(null);

  const totalVotes = agreeCount + passCount;
  const agreePercentage = totalVotes > 0 ? Math.round((agreeCount / totalVotes) * 100) : 0;
  const isConsensus = agreePercentage >= 75 || card.status === 'CONSENSUS_REACHED';

  const handleVote = (choice: 'AGREE' | 'PASS') => {
    if (userChoice === choice) return;
    if (choice === 'AGREE') {
      setAgreeCount((prev) => prev + 1);
      if (userChoice === 'PASS') setPassCount((prev) => Math.max(0, prev - 1));
    } else {
      setPassCount((prev) => prev + 1);
      if (userChoice === 'AGREE') setAgreeCount((prev) => Math.max(0, prev - 1));
    }
    setUserChoice(choice);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-3.5 hover:border-slate-300 transition-all select-none">
      {/* Top Proposer & Status Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            alt={card.placeName}
            src={card.imageUrl}
            className="w-11 h-11 rounded-xl object-cover shrink-0 border border-slate-100 shadow-sm"
          />
          <div className="min-w-0">
            <h3 className="text-[13px] font-bold text-slate-900 truncate">
              {card.placeName}
            </h3>
            <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#FF6500]" />
              <span>
                {card.proposerName} đề xuất • {card.proposedAgo}
              </span>
            </div>
          </div>
        </div>

        <span
          className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border shrink-0 ${
            isConsensus
              ? 'text-emerald-700 bg-emerald-50 border-emerald-200/60'
              : 'text-amber-700 bg-amber-50 border-amber-200/60'
          }`}
        >
          {isConsensus ? 'Đã đủ 4/4 vote' : 'Đang vote'}
        </span>
      </div>

      {/* Progress & Voting Bar Container */}
      <div className="bg-slate-50 rounded-xl p-3 space-y-2.5 border border-slate-100">
        <div className="flex items-center justify-between text-[12px]">
          <span className="font-bold text-slate-700 flex items-center gap-1.5">
            <span className={isConsensus ? 'text-emerald-600' : 'text-orange-600'}>
              {agreePercentage}% Đồng ý
            </span>
            <span className="text-slate-400 font-normal">
              ({agreeCount}/{card.totalMembers} thành viên)
            </span>
          </span>

          {/* Voter Avatar Cluster */}
          <div className="flex items-center -space-x-1.5">
            {card.voters.map((voter, idx) => (
              <span
                key={idx}
                className="w-5 h-5 rounded-full text-white text-[9px] font-bold flex items-center justify-center ring-2 ring-white shadow-xs"
                style={{ backgroundColor: voter.color }}
                title={`${voter.name}: ${voter.choice === 'AGREE' ? 'Đồng ý' : 'Bỏ qua'}`}
              >
                {voter.name.charAt(0)}
              </span>
            ))}
          </div>
        </div>

        {/* Dual Progress Bar */}
        <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden flex">
          <div
            className="bg-[#FF6500] h-full transition-all duration-300"
            style={{ width: `${agreePercentage}%` }}
          />
          <div
            className="bg-slate-400 h-full transition-all duration-300"
            style={{ width: `${100 - agreePercentage}%` }}
          />
        </div>

        {/* Vote Buttons */}
        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            onClick={() => handleVote('AGREE')}
            className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[12px] font-semibold transition-all shadow-xs ${
              userChoice === 'AGREE'
                ? 'bg-[#FF6500] text-white ring-2 ring-orange-400'
                : 'bg-white hover:bg-orange-50 text-slate-700 border border-slate-200'
            }`}
          >
            <ThumbsUp className="h-3.5 w-3.5" />
            <span>Đồng ý ({agreeCount})</span>
          </button>
          <button
            onClick={() => handleVote('PASS')}
            className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[12px] font-medium transition-all ${
              userChoice === 'PASS'
                ? 'bg-slate-800 text-white'
                : 'bg-white hover:bg-slate-100 text-slate-600 border border-slate-200'
            }`}
          >
            <ThumbsDown className="h-3.5 w-3.5" />
            <span>Bỏ qua ({passCount})</span>
          </button>
        </div>
      </div>

      {/* Note Quote from Proposer */}
      {card.note && (
        <div className="bg-slate-50 border border-slate-200/60 rounded-xl p-2.5 flex items-start gap-2 text-[12px]">
          <MessageSquare className="h-4 w-4 text-[#FF6500] mt-0.5 shrink-0" />
          <div className="leading-relaxed text-slate-600">
            <span className="font-bold text-slate-800">
              {card.proposerName} (Đề xuất):{' '}
            </span>
            “{card.note}”
          </div>
        </div>
      )}

      {/* Commit to Itinerary Button */}
      <button
        onClick={() => onCommitToItinerary?.(card)}
        className={`w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-[12px] font-semibold transition-all shadow-sm ${
          isConsensus
            ? 'bg-slate-900 hover:bg-slate-800 text-white active:scale-[0.98]'
            : 'bg-slate-100 text-slate-400 cursor-not-allowed'
        }`}
        disabled={!isConsensus}
      >
        <CheckCircle className="h-4 w-4 text-emerald-400" />
        <span>
          {isConsensus
            ? `✓ Chuyển vào lịch trình (${card.targetDayLabel || 'Lịch trình'})`
            : 'Chờ thêm bình chọn để đồng thuận'}
        </span>
      </button>
    </div>
  );
};
