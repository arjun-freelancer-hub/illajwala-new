import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Min,
  MinLength,
} from 'class-validator';

export class CreateClinicOnboardingDto {
  @IsString()
  @MinLength(2)
  clinicName: string;

  @IsString()
  @Matches(/^[a-z0-9-]+$/, { message: 'Slug may only contain lowercase letters, numbers, and hyphens' })
  slug: string;

  @IsString()
  locality: string;

  @IsOptional()
  @IsString()
  city?: string;

  @IsString()
  address: string;

  @IsOptional()
  @IsString()
  clinicPhone?: string;

  @IsOptional()
  @IsString()
  timings?: string;

  @IsOptional()
  @IsBoolean()
  isVerified?: boolean;

  @IsString()
  doctorName: string;

  @IsString()
  @Matches(/^\d{10}$/, { message: 'Doctor phone must be 10 digits' })
  doctorPhone: string;

  @IsString()
  @MinLength(6)
  doctorPassword: string;

  @IsString()
  specialty: string;

  @IsString()
  qualification: string;

  @IsString()
  registrationNo: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  consultationFee?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  avgConsultMins?: number;

  @IsString()
  receptionistName: string;

  @IsString()
  @Matches(/^\d{10}$/, { message: 'Receptionist phone must be 10 digits' })
  receptionistPhone: string;

  @IsString()
  @MinLength(6)
  receptionistPassword: string;
}
