import type { Vote } from '../types/interaction.types';
export const nextActionLabel = {
  VOTING: 'Đang bình chọn', AWAITING_RESOLUTION: 'Đang xử lý kết quả', CONFIRM_TOP_OPTION: 'Chờ chốt địa điểm', FOLLOW_RUNOFF: 'Đã chuyển sang vòng phụ',
  ORGANIZER_CHOOSE_TIED_OPTION: 'Cần chọn trong các điểm hòa', REOPEN_ONCE: 'Có thể mở lại một lần', ORGANIZER_CHOOSE_OPTION: 'Cần chọn địa điểm', ORGANIZER_CHOOSE_OR_CANCEL: 'Chọn địa điểm hoặc hủy', NONE: 'Đã kết thúc',
} as const;
export function confirmableOptions(vote: Vote) {
  if (['CONFIRM_TOP_OPTION', 'ORGANIZER_CHOOSE_TIED_OPTION'].includes(vote.nextAction)) {
    const maximum = Math.max(0, ...vote.options.map((option) => option.voteCount));
    return vote.options.filter((option) => option.voteCount === maximum);
  }
  return ['ORGANIZER_CHOOSE_OPTION', 'ORGANIZER_CHOOSE_OR_CANCEL'].includes(vote.nextAction) ? vote.options : [];
}
