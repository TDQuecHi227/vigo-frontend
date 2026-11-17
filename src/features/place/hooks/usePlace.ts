import { useQuery } from '@tanstack/react-query';
import { placeApi } from '../api/placeApi';
export const placeKey = (id: string) => ['place', id] as const;
export function usePlace(id?: string) { return useQuery({ queryKey: placeKey(id || ''), queryFn: ({ signal }) => placeApi.get(id!, signal), enabled: !!id, staleTime: 600_000 }); }
