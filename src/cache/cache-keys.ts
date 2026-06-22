export const CacheKeys = {
  userDetail: (id: number) => `user:${id}` as const,

  storyList: (page: number, limit: number) =>
    `stories:list:p${page}:l${limit}` as const,

  storyDetail: (id: number) => `story:${id}` as const,
} as const;
