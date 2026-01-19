import {
  Body,
  Controller,
  Delete,
  Param,
  Patch,
  UseGuards,
} from '@nestjs/common';

import { JwtAuthGuard } from 'src/user/auth/guards/jwt-auth.guard';
import { PageService } from '../services/page.service';
import { UpdatePageDto } from '../dtos/page.dto';
import { SuccessResponse } from 'src/common/types/success-response';

@Controller('pages')
@UseGuards(JwtAuthGuard)
export class PageController {
  constructor(private readonly pageService: PageService) {}

  @Patch(':id')
  public async update(
    @Param('id') id: number,
    @Body() dto: UpdatePageDto,
  ): Promise<SuccessResponse> {
    await this.pageService.update(id, dto);
    return { message: 'Page updated successfully' };
  }

  @Delete(':id')
  public async delete(@Param('id') id: number): Promise<SuccessResponse> {
    await this.pageService.deleteById(id);
    return { message: 'Page deleted successfully' };
  }
}
