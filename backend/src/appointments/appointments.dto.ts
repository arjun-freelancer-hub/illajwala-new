import {
  ArrayNotEmpty,
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
  MinLength,
} from 'class-validator';
import { AppointmentStatus } from '../generated/prisma/client';

export class BookAppointmentDto {
  @IsString()
  clinicId: string;

  @IsString()
  doctorId: string;

  @IsString()
  @MinLength(2)
  patientName: string;

  @IsString()
  @Matches(/^\d{10}$/, { message: 'Patient phone must be a 10-digit mobile number' })
  patientPhone: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(120)
  patientAge?: number;

  @IsOptional()
  @IsString()
  appointmentDate?: string; // YYYY-MM-DD
}

export class WalkInAppointmentDto {
  @IsOptional()
  @IsString()
  doctorId?: string;

  @IsString()
  @MinLength(2)
  patientName: string;

  @IsString()
  @Matches(/^\d{10}$/, { message: 'Patient phone must be a 10-digit mobile number' })
  patientPhone: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(120)
  patientAge?: number;

  @IsOptional()
  @IsString()
  appointmentDate?: string;
}

export class CallNextDto {
  @IsOptional()
  @IsString()
  doctorId?: string;

  @IsOptional()
  @IsString()
  appointmentDate?: string;
}

export class AddDelayDto {
  @IsOptional()
  @IsString()
  doctorId?: string;

  @IsInt()
  @Min(-60)
  @Max(240)
  deltaMinutes: number;

  @IsOptional()
  @IsString()
  appointmentDate?: string;
}

export class UpdateStatusDto {
  @IsEnum(AppointmentStatus)
  status: AppointmentStatus;
}

export class UpdatePaymentStatusDto {
  @IsBoolean()
  feePaid: boolean;

  @IsOptional()
  @IsInt()
  @Min(0)
  paidAmount?: number;
}

export class ReorderQueueDto {
  @IsOptional()
  @IsString()
  doctorId?: string;

  @IsOptional()
  @IsString()
  appointmentDate?: string;

  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  orderedIds: string[];
}
