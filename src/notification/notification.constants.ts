import { NotificationType } from './entities/notification.entity';

export const NOTIFICATION_TYPE_MAP = {
  like: NotificationType.LIKE,
  comment: NotificationType.COMMENT,
  story_reply: NotificationType.STORY_REPLY,
  comment_like: NotificationType.COMMENT_LIKE,
} as const;
