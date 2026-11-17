export const interactionKeys = {
  all: (tripId: string) => ['interaction', tripId] as const,
  votes: (tripId: string, itemId: string) => ['interaction', tripId, itemId, 'votes'] as const,
  comments: (tripId: string, itemId: string, page: number) => ['interaction', tripId, itemId, 'comments', page] as const,
};
