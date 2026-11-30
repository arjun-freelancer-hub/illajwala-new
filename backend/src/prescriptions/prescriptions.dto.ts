import { IsArray, IsOptional, IsString } from 'class-validator';

export class DigitalPrescriptionDto {
  @IsString()
  appointmentId: string;

  @IsOptional()
  @IsString()
  diagnosis?: string;

  @IsOptional()
  @IsArray()
  medicines?: { name: string; dosage: string; duration: string }[];

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsString()
  followUpDate?: string;
}
