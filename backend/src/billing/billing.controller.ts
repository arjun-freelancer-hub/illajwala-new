import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { Role } from '../generated/prisma/client';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { CreateBillingDto } from './billing.dto';
import { BillingService } from './billing.service';

@Controller('billing')
export class BillingController {
  constructor(private readonly billingService: BillingService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.DOCTOR, Role.RECEPTIONIST)
  @Post()
  createInvoice(@CurrentUser() user: AuthUser, @Body() dto: CreateBillingDto) {
    return this.billingService.createOrUpdateInvoice(user, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.DOCTOR, Role.RECEPTIONIST, Role.PATIENT)
  @Get(':appointmentId')
  getInvoice(@Param('appointmentId') appointmentId: string) {
    return this.billingService.getByAppointment(appointmentId);
  }
}
