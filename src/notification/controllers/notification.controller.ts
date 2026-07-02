import {
  ClassSerializerInterceptor,
  Controller,
  Get,
  Param,
  Patch,
  Query,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';

import { JwtAuthGuard } from 'src/user/auth/guards/jwt-auth.guard';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';
import {
  SuccessResponse,
  PaginatedSuccessResponse,
} from 'src/common/types/success-response';
import { NotificationService } from '../services/notification.service';
import { Notification } from '../entities/notification.entity';

@Controller('notifications')
@UseGuards(JwtAuthGuard)
@UseInterceptors(ClassSerializerInterceptor)
export class NotificationController {
  constructor(private readonly notificationService: NotificationService) {}

  @Get()
  public async getNotifications(
    @CurrentUser('id') userId: number,
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 20,
  ): Promise<PaginatedSuccessResponse<Notification[]>> {
    const [notifications, total] =
      await this.notificationService.getByRecipientPaginated(
        userId,
        page,
        limit,
      );

    return {
      message: 'Notifications fetched successfully',
      data: notifications,
      pagination: {
        total,
        page,
        totalPages: Math.ceil(total / limit),
        limit,
      },
    };
  }

  @Get('unread-count')
  public async getUnreadCount(
    @CurrentUser('id') userId: number,
  ): Promise<SuccessResponse<{ count: number }>> {
    const count = await this.notificationService.getUnreadCount(userId);

    return {
      message: 'Unread count fetched successfully',
      data: { count },
    };
  }

  @Patch(':id/read')
  public async markAsRead(
    @Param('id') id: number,
    @CurrentUser('id') userId: number,
  ): Promise<SuccessResponse> {
    await this.notificationService.markAsRead(id, userId);

    return {
      message: 'Notification marked as read',
    };
  }

  @Patch('read-all')
  public async markAllAsRead(
    @CurrentUser('id') userId: number,
  ): Promise<SuccessResponse> {
    await this.notificationService.markAllAsRead(userId);

    return {
      message: 'All notifications marked as read',
    };
  }
}
