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

export class AddDoctorAdminDto {
  @IsString()
  @MinLength(2)
  name: string;

  @IsString()
  @Matches(/^\d{10}$/, { message: 'Doctor phone must be 10 digits' })
  phone: string;

  @IsString()
  @MinLength(6)
  password: string;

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

  @IsOptional()
  @IsString()
  timings?: string;
}

export class UpdateDoctorAdminDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  name?: string;

  @IsOptional()
  @IsString()
  @Matches(/^\d{10}$/, { message: 'Doctor phone must be 10 digits' })
  phone?: string;

  @IsOptional()
  @IsString()
  @MinLength(6)
  password?: string;

  @IsOptional()
  @IsString()
  specialty?: string;

  @IsOptional()
  @IsString()
  qualification?: string;

  @IsOptional()
  @IsString()
  registrationNo?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  consultationFee?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  avgConsultMins?: number;
}

export class AddStaffAdminDto {
  @IsString()
  @MinLength(2)
  name: string;

  @IsString()
  @Matches(/^\d{10}$/, { message: 'Staff phone must be 10 digits' })
  phone: string;

  @IsString()
  @MinLength(6)
  password: string;
}

export class UpdateStaffAdminDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  name?: string;

  @IsOptional()
  @IsString()
  @Matches(/^\d{10}$/, { message: 'Staff phone must be 10 digits' })
  phone?: string;

  @IsOptional()
  @IsString()
  @MinLength(6)
  password?: string;
}
