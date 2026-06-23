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
} as const;
