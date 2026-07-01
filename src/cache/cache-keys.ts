export const CacheKeys = {
  userDetail: (id: number) => `user:${id}` as const,

  storyList: (
    page: number,
    limit: number,
    sortDir?: 'ASC' | 'DESC',
    userId?: number,
  ) => {
    let key = `stories:list:p${page}:l${limit}`;
    if (sortDir) key += `:${sortDir}`;
    if (userId !== undefined) key += `:u${userId}`;
    return key;
  },

  storyDetail: (id: number) => `story:${id}` as const,

  storyDraftList: (
    userId: number,
    page: number,
    limit: number,
    sortDir?: 'ASC' | 'DESC',
  ) => {
    let key = `stories:drafts:u${userId}:p${page}:l${limit}`;
    if (sortDir) key += `:${sortDir}`;
    return key;
  },

  storyPopularList: (page: number, limit: number, sortDir?: 'ASC' | 'DESC') => {
    let key = `stories:popular:p${page}:l${limit}`;
    if (sortDir) key += `:${sortDir}`;
    return key;
  },

  storyLikedList: (
    userId: number,
    page: number,
    limit: number,
    sortDir?: 'ASC' | 'DESC',
  ) => {
    let key = `stories:liked:u${userId}:p${page}:l${limit}`;
    if (sortDir) key += `:${sortDir}`;
    return key;
  },
} as const;
