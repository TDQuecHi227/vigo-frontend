import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/features/auth/stores/authStore';
import { photoApi } from '../api/photoApi';
import { albumRefetchInterval, mergePhotoLinks } from '../utils/photoRules';
import type { PhotoUpload, TripPhoto } from '../types/photo.types';

export const photoKeys = { album: (tripId: string, itemId: string, userId: string) => ['trip-photos', tripId, itemId, userId] as const };
export function usePhotoAlbum(tripId: string, itemId: string) {
  const userId = useAuthStore((state) => state.user?.id || '');
  const forceLinks = useRef(false);
  const query = useQuery({
    queryKey: photoKeys.album(tripId, itemId, userId), queryFn: ({ signal }) => photoApi.list(tripId, itemId, signal),
    enabled: !!tripId && !!itemId && !!userId,
    staleTime: 0, gcTime: 0, retry: false, refetchOnMount: 'always', refetchOnWindowFocus: true,
    refetchInterval: (query) => query.state.status === 'error' ? false : albumRefetchInterval(query.state.data, Date.now()),
    structuralSharing: (previous, next) => forceLinks.current ? next : mergePhotoLinks(previous as TripPhoto[] | undefined, next as TripPhoto[], Date.now()),
  });
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const update = () => setNow(Date.now()); const timer = setInterval(update, 10_000); window.addEventListener('focus', update); return () => { clearInterval(timer); window.removeEventListener('focus', update); }; }, []);
  async function refresh() {
    forceLinks.current = true;
    try { return await query.refetch(); } finally { forceLinks.current = false; }
  }
  return { ...query, now, refresh };
}
export function usePhotoActions(tripId: string, itemId: string) {
  const userId = useAuthStore((state) => state.user?.id || '');
  const client = useQueryClient();
  const key = photoKeys.album(tripId, itemId, userId);
  const sameUser = () => userId && useAuthStore.getState().user?.id === userId && useAuthStore.getState().isAuthenticated;
  const upload = useMutation({ mutationFn: (input: PhotoUpload) => photoApi.upload(tripId, itemId, input), retry: false,
    onSuccess: (photo) => {
      if (!sameUser()) return;
      client.setQueryData<TripPhoto[]>(key, (old) => [photo, ...(old || []).filter((value) => value.id !== photo.id)]);
      void client.invalidateQueries({ queryKey: key });
    },
    onError: () => { if (sameUser()) void client.invalidateQueries({ queryKey: key }); },
  });
  const remove = useMutation({ mutationFn: (id: string) => photoApi.remove(tripId, itemId, id), retry: false,
    onSuccess: (_, id) => {
      if (!sameUser()) return;
      client.setQueryData<TripPhoto[]>(key, (old) => (old || []).filter((value) => value.id !== id));
      void client.invalidateQueries({ queryKey: key });
    },
    onError: () => { if (sameUser()) void client.invalidateQueries({ queryKey: key }); },
  });
  return { upload, remove };
}
