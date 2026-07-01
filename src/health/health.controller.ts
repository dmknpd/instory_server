import { Controller, Get } from '@nestjs/common';
import { type SuccessResponse } from 'src/common/types/success-response';

@Controller('health')
export class HealthController {
  @Get()
  public check(): SuccessResponse<{ status: string; timestamp: string }> {
    return {
      message: 'OK',
      data: {
        status: 'healthy',
        timestamp: new Date().toISOString(),
      },
    };
  }
}
