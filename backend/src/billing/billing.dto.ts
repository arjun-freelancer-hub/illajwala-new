import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsInt,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';
import { PaymentMode } from '../generated/prisma/client';

export class BillingItemDto {
  @IsString()
  name: string;

  @IsInt()
  @Min(0)
  amount: number;
}

export class CreateBillingDto {
  @IsString()
  appointmentId: string;

  @IsEnum(PaymentMode)
  paymentMode: PaymentMode;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => BillingItemDto)
  items: BillingItemDto[];
}
