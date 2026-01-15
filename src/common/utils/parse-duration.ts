import { InternalServerErrorException } from '@nestjs/common';
import { TimeUnit } from 'src/user/auth/types/time-unit.type';

export function parseDuration(duration: TimeUnit): number {
  const match = duration.match(/^(\d+)([smhd])$/);
  if (!match) {
    throw new InternalServerErrorException(
      `Invalid duration format in config: "${duration}". Expected format like "15m", "7d".`,
    );
  }

  const value = Number(match[1]);
  const unit = match[2];

  switch (unit) {
    case 's':
      return value * 1000;
    case 'm':
      return value * 60 * 1000;
    case 'h':
      return value * 60 * 60 * 1000;
    case 'd':
      return value * 24 * 60 * 60 * 1000;
    default:
      throw new InternalServerErrorException(
        `Invalid time unit "${unit}" in duration: "${duration}". Use one of [s, m, h, d].`,
      );
  }
}
