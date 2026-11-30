import { IsOptional, IsString, Matches, MinLength } from 'class-validator';

export class LoginDto {
  @IsString()
  @Matches(/^\d{10}$/, { message: 'Phone must be a 10-digit mobile number' })
  phone: string;

  @IsString()
  @MinLength(6)
  password: string;
}

export class RequestOtpDto {
  @IsString()
  @Matches(/^\d{10}$/, { message: 'Phone must be a 10-digit mobile number' })
  phone: string;

  @IsOptional()
  @IsString()
  name?: string;
}

export class VerifyOtpDto {
  @IsString()
  @Matches(/^\d{10}$/, { message: 'Phone must be a 10-digit mobile number' })
  phone: string;

  @IsString()
  @Matches(/^\d{6}$/, { message: 'OTP must be 6 digits' })
  otp: string;
}
