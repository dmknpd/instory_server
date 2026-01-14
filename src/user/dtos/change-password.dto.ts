import { IsNotEmpty, MaxLength, MinLength } from 'class-validator';
import { MatchPassword } from 'src/common/decorators/match-password.decorator';

export class ChangePasswordDto {
  @IsNotEmpty({ message: 'Old password is required' })
  oldPassword: string;

  @IsNotEmpty({ message: 'Password is required' })
  @MinLength(6, { message: 'Password must be at least 6 characters' })
  @MaxLength(100, { message: 'Password must be at most 100 characters' })
  password: string;

  @IsNotEmpty({ message: 'Confirm password is required' })
  @MatchPassword({ message: 'Confirm password must match password' })
  confirmPassword: string;
}
