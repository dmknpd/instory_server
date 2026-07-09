import {
  Body,
  ClassSerializerInterceptor,
  Controller,
  Delete,
  Param,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';

import { JwtAuthGuard } from 'src/user/auth/guards/jwt-auth.guard';
import { PageService } from '../services/page.service';
import { SuccessResponse } from 'src/common/types/success-response';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';

@Controller('stories/:storyId/pages')
@UseGuards(JwtAuthGuard)
@UseInterceptors(ClassSerializerInterceptor)
export class PageController {
  constructor(private readonly pageService: PageService) {}

  @Delete(':id')
  public async delete(
    @Param('id') id: number,
    @CurrentUser('id') userId: number,
  ): Promise<SuccessResponse> {
    await this.pageService.deleteById(id, userId);

    return { message: 'Page deleted successfully' };
  }
}
