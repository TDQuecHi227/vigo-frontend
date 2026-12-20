import { useState, useEffect, useRef } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { differenceInCalendarDays } from 'date-fns';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { VndInput } from '@/components/ui/VndInput';
import { Button } from '@/components/ui/Button';
import { useCreateTrip } from '../hooks/useTrips';
import { placeApi } from '@/features/place/api/placeApi';
import type { DestinationResult } from '@/features/place/types/place.types';
import { useDebounce } from '@/hooks/useDebounce';
import { Compass, MapPin, Calendar, Wallet, CheckCircle2, Loader2, X } from 'lucide-react';

const createTripSchema = z
  .object({
    name: z.string().min(3, 'Tên chuyến đi phải có ít nhất 3 ký tự'),
    destination: z.string().min(2, 'Vui lòng chọn hoặc nhập điểm đến'),
    startDate: z
      .string()
      .min(1, 'Vui lòng chọn ngày bắt đầu')
      .refine((val) => !Number.isNaN(new Date(`${val}T00:00:00`).getTime()), {
        message: 'Ngày bắt đầu không hợp lệ',
      }),
    endDate: z
      .string()
      .min(1, 'Vui lòng chọn ngày kết thúc')
      .refine((val) => !Number.isNaN(new Date(`${val}T00:00:00`).getTime()), {
        message: 'Ngày kết thúc không hợp lệ',
      }),
    estimatedBudget: z.number().min(0, 'Ngân sách phải lớn hơn hoặc bằng 0'),
  })
  .refine(
    (data) =>
      new Date(`${data.endDate}T00:00:00`) >= new Date(`${data.startDate}T00:00:00`),
    {
      message: 'Ngày kết thúc phải sau hoặc cùng ngày bắt đầu',
      path: ['endDate'],
    }
  )
  .refine(
    (data) =>
      differenceInCalendarDays(
        new Date(`${data.endDate}T00:00:00`),
        new Date(`${data.startDate}T00:00:00`)
      ) <= 59,
    {
      message: 'Chuyến đi tối đa 60 ngày',
      path: ['endDate'],
    }
  );

type CreateTripFormData = z.infer<typeof createTripSchema>;

export interface CreateTripModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (tripId: string) => void;
  initialName?: string;
  initialDestination?: string;
}

function getDefaultDates() {
  const today = new Date();
  const next3Days = new Date(today);
  next3Days.setDate(today.getDate() + 3);
  return {
    startDate: today.toISOString().split('T')[0],
    endDate: next3Days.toISOString().split('T')[0],
  };
}

export function CreateTripModal({
  isOpen,
  onClose,
  onSuccess,
  initialName = '',
  initialDestination = '',
}: CreateTripModalProps) {
  const { mutate: createTrip, isPending } = useCreateTrip();

  const [destinationQuery, setDestinationQuery] = useState(initialDestination);
  const [selectedDestination, setSelectedDestination] = useState<DestinationResult | null>(null);
  const [destinationResults, setDestinationResults] = useState<DestinationResult[]>([]);
  const [isSearchingDest, setIsSearchingDest] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    control,
    formState: { errors },
  } = useForm<CreateTripFormData>({
    resolver: zodResolver(createTripSchema),
    defaultValues: {
      name: initialName,
      destination: initialDestination,
      startDate: getDefaultDates().startDate,
      endDate: getDefaultDates().endDate,
      estimatedBudget: 10000000,
    },
  });

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const startDateValue = useWatch({ control, name: 'startDate' });
  const debouncedQuery = useDebounce(destinationQuery, 300);

  // Search destination using BE Goong API
  useEffect(() => {
    let active = true;

    if (!debouncedQuery || debouncedQuery.trim().length < 2) {
      void Promise.resolve().then(() => {
        if (active) {
          setDestinationResults([]);
          setIsSearchingDest(false);
        }
      });
      return () => {
        active = false;
      };
    }

    if (selectedDestination && selectedDestination.name === debouncedQuery) {
      return;
    }

    const cleanQuery =
      debouncedQuery
        .replace(/^(đi|chuyến đi|du lịch|khám phá|tour)\s+/i, '')
        .trim() || debouncedQuery;

    void Promise.resolve()
      .then(() => {
        if (active) setIsSearchingDest(true);
        return placeApi.getDestinations(cleanQuery);
      })
      .then((res) => {
        if (active) {
          setDestinationResults(res || []);
          setIsDropdownOpen(true);
        }
      })
      .catch(() => {
        if (active) setDestinationResults([]);
      })
      .finally(() => {
        if (active) setIsSearchingDest(false);
      });

    return () => {
      active = false;
    };
  }, [debouncedQuery, selectedDestination]);

  const handleSelectDestination = (dest: DestinationResult) => {
    setSelectedDestination(dest);
    setDestinationQuery(dest.name);
    setValue('destination', dest.name, { shouldValidate: true });
    setIsDropdownOpen(false);
  };

  const handleClearDestination = () => {
    setSelectedDestination(null);
    setDestinationQuery('');
    setValue('destination', '', { shouldValidate: true });
    setDestinationResults([]);
    setIsDropdownOpen(false);
  };

  const onSubmit = (data: CreateTripFormData) => {
    createTrip(
      {
        name: data.name,
        destination: data.destination,
        latitude: selectedDestination?.latitude,
        longitude: selectedDestination?.longitude,
        startDate: new Date(data.startDate).toISOString(),
        endDate: new Date(data.endDate).toISOString(),
        estimatedBudget: data.estimatedBudget,
      },
      {
        onSuccess: (newTrip) => {
          reset();
          setSelectedDestination(null);
          setDestinationQuery('');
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
          placeholder="Ví dụ: Khám phá Vũng Tàu cùng hội bạn thân"
          leadingIcon={<Compass className="h-4 w-4" />}
          error={errors.name?.message}
          {...register('name')}
        />

        {/* Destination with Autocomplete */}
        <div className="relative space-y-1.5" ref={dropdownRef}>
          <div className="flex items-center justify-between">
            <label className="text-sm font-semibold text-slate-800">
              Điểm đến chính
            </label>
            {selectedDestination && (
              <span className="text-xs text-emerald-600 font-semibold flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                Đã ghim tọa độ
              </span>
            )}
          </div>

          <div className="relative">
            <input
              type="text"
              placeholder="Nhập thành phố (VD: Vũng Tàu, Đà Nẵng, Nha Trang...)"
              value={destinationQuery}
              onChange={(e) => {
                const val = e.target.value;
                setDestinationQuery(val);
                setValue('destination', val, { shouldValidate: true });
                if (val.trim().length < 2) {
                  setDestinationResults([]);
                  setIsSearchingDest(false);
                  setIsDropdownOpen(false);
                }
                if (selectedDestination && val !== selectedDestination.name) {
                  setSelectedDestination(null);
                }
              }}
              onFocus={() => {
                if (destinationResults.length > 0) setIsDropdownOpen(true);
              }}
              className={`w-full rounded-xl border bg-white px-3.5 py-2.5 pl-10 pr-9 text-sm text-slate-900 transition-colors focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary ${errors.destination ? 'border-red-500' : 'border-slate-200'
                }`}
            />
            <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />

            {isSearchingDest ? (
              <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-ink-primary" />
            ) : destinationQuery ? (
              <button
                type="button"
                onClick={handleClearDestination}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            ) : null}
          </div>

          {errors.destination && (
            <p className="text-xs text-red-500 mt-1">{errors.destination.message}</p>
          )}

          {/* Autocomplete Dropdown */}
          {isDropdownOpen && destinationResults.length > 0 && (
            <div className="absolute left-0 right-0 top-full mt-1.5 z-50 bg-white border border-slate-200/90 rounded-2xl shadow-xl p-1.5 max-h-56 overflow-y-auto space-y-1 animate-in fade-in duration-100">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-3 py-1">
                Gợi ý điểm đến ({destinationResults.length})
              </div>
              {destinationResults.map((dest, idx) => (
                <button
                  key={dest.externalPlaceId || `${dest.name}-${idx}`}
                  type="button"
                  onClick={() => handleSelectDestination(dest)}
                  className="w-full text-left p-2.5 hover:bg-surface/80 rounded-xl transition-colors flex items-start gap-2.5 group cursor-pointer"
                >
                  <div className="w-7 h-7 rounded-lg bg-secondary-soft/70 text-ink-primary flex items-center justify-center shrink-0 mt-0.5 group-hover:bg-primary group-hover:text-white transition-colors">
                    <MapPin className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-slate-900 group-hover:text-ink-primary transition-colors truncate">
                      {dest.name}
                    </div>
                    <div className="text-xs text-slate-500 truncate mt-0.5">
                      {dest.address}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Selected badge details */}
          {selectedDestination && (
            <div className="mt-1 flex items-center gap-2 p-2 rounded-xl bg-emerald-50 border border-emerald-200/80 text-emerald-800 text-xs">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              <div className="truncate">
                <span className="font-bold">{selectedDestination.name}: </span>
                <span className="text-slate-600">{selectedDestination.address}</span>
              </div>
            </div>
          )}
        </div>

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
            min={startDateValue || undefined}
            leadingIcon={<Calendar className="h-4 w-4" />}
            error={errors.endDate?.message}
            {...register('endDate')}
          />
        </div>

        {/* Estimated Budget */}
        <Controller
          name="estimatedBudget"
          control={control}
          render={({ field }) => (
            <VndInput
              label="Ngân sách dự tính (VNĐ)"
              placeholder="10.000.000"
              leadingIcon={<Wallet className="h-4 w-4" />}
              error={errors.estimatedBudget?.message}
              helperText="Chi phí ước tính ban đầu cho toàn bộ nhóm."
              value={field.value}
              onBlur={field.onBlur}
              onValueChange={(_raw, num) => field.onChange(num ?? 0)}
            />
          )}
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
