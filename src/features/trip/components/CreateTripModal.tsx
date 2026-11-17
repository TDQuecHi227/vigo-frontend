import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { useCreateTrip } from '../hooks/useTrips';
import { Compass, MapPin, Calendar, Wallet } from 'lucide-react';
import { dateInTrip, tripInstant } from '@/features/trip-planner/utils/schedule';

const createTripSchema = z
  .object({
    name: z.string().min(3, 'Tên chuyến đi phải có ít nhất 3 ký tự'),
    destination: z.string().min(2, 'Vui lòng nhập điểm đến'),
    startDate: z.string().min(1, 'Vui lòng chọn ngày bắt đầu'),
    endDate: z.string().min(1, 'Vui lòng chọn ngày kết thúc'),
    estimatedBudget: z.number().min(0, 'Ngân sách phải lớn hơn hoặc bằng 0'),
  })
  .refine((data) => new Date(data.endDate) >= new Date(data.startDate), {
    message: 'Ngày kết thúc phải sau hoặc cùng ngày bắt đầu',
    path: ['endDate'],
  });

type CreateTripFormData = z.infer<typeof createTripSchema>;

export interface CreateTripModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (tripId: string) => void;
}

function getDefaultDates() {
  const today = new Date();
  const next3Days = new Date(today);
  next3Days.setDate(today.getDate() + 3);
  return {
    startDate: dateInTrip(today.toISOString()),
    endDate: dateInTrip(next3Days.toISOString()),
  };
}

export function CreateTripModal({ isOpen, onClose, onSuccess }: CreateTripModalProps) {
  const { mutate: createTrip, isPending } = useCreateTrip();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateTripFormData>({
    resolver: zodResolver(createTripSchema),
    defaultValues: {
      name: '',
      destination: '',
      startDate: getDefaultDates().startDate,
      endDate: getDefaultDates().endDate,
      estimatedBudget: 10000000,
    },
  });

  const onSubmit = (data: CreateTripFormData) => {
    createTrip(
      {
        name: data.name,
        destination: data.destination,
        startDate: tripInstant(data.startDate),
        endDate: tripInstant(data.endDate, true),
        estimatedBudget: data.estimatedBudget,
      },
      {
        onSuccess: (newTrip) => {
          reset();
          onClose();
          if (onSuccess) onSuccess(newTrip.id);
        },
      }
    );
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Tạo Chuyến Đi Mới"
      description="Lên kế hoạch, mời bạn bè cùng tham gia và bình chọn lịch trình lý tưởng."
      maxWidth="md"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 text-left">
        {/* Trip Name */}
        <Input
          label="Tên chuyến đi"
          placeholder="Ví dụ: Khám phá Đà Nẵng - Hội An cùng hội bạn"
          leadingIcon={<Compass className="h-4 w-4" />}
          error={errors.name?.message}
          {...register('name')}
        />

        {/* Destination */}
        <Input
          label="Điểm đến chính"
          placeholder="Ví dụ: Đà Nẵng, Quảng Nam"
          leadingIcon={<MapPin className="h-4 w-4" />}
          error={errors.destination?.message}
          {...register('destination')}
        />

        {/* Date range grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <Input
            label="Ngày bắt đầu"
            type="date"
            leadingIcon={<Calendar className="h-4 w-4" />}
            error={errors.startDate?.message}
            {...register('startDate')}
          />

          <Input
            label="Ngày kết thúc"
            type="date"
            leadingIcon={<Calendar className="h-4 w-4" />}
            error={errors.endDate?.message}
            {...register('endDate')}
          />
        </div>

        {/* Estimated Budget */}
        <Input
          label="Ngân sách dự tính (VNĐ)"
          type="number"
          step="500000"
          placeholder="10000000"
          leadingIcon={<Wallet className="h-4 w-4" />}
          error={errors.estimatedBudget?.message}
          helperText="Chi phí ước tính ban đầu cho toàn bộ nhóm."
          {...register('estimatedBudget', { valueAsNumber: true })}
        />

        {/* Submit Button */}
        <div className="pt-3">
          <Button
            type="submit"
            variant="cta"
            className="w-full text-base font-bold shadow-md hover:shadow-lg"
            isLoading={isPending}
          >
            Tạo Chuyến Đi Ngay
          </Button>
        </div>
      </form>
    </Modal>
  );
}
