import { IsEmail, MinLength, MaxLength, IsNotEmpty } from 'class-validator';

import { MatchPassword } from 'src/common/decorators/match-password.decorator';

export class RegisterDto {
  @IsNotEmpty({ message: 'Email is required' })
  @IsEmail({}, { message: 'Email must be a valid email address' })
  @MaxLength(100, { message: 'Email must be at most 100 characters' })
  email: string;

  @IsNotEmpty({ message: 'Password is required' })
  @MinLength(6, { message: 'Password must be at least 6 characters' })
  @MaxLength(100, { message: 'Password must be at most 100 characters' })
  password: string;

  @IsNotEmpty({ message: 'Confirm password is required' })
  @MatchPassword({ message: 'Confirm password must match password' })
  confirmPassword: string;
}
