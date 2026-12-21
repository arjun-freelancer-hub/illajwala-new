import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { Role } from '../generated/prisma/client';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import {
  AddDelayDto,
  BookAppointmentDto,
  CallNextDto,
  ReorderQueueDto,
  UpdatePaymentStatusDto,
  UpdateStatusDto,
  WalkInAppointmentDto,
} from './appointments.dto';
import { AppointmentsService } from './appointments.service';

@Controller('appointments')
export class AppointmentsController {
  constructor(private readonly appointmentsService: AppointmentsService) {}

  @Post('book')
  book(@Body() dto: BookAppointmentDto) {
    return this.appointmentsService.bookToken(dto);
  }

  @Get('track/:id')
  track(@Param('id') id: string) {
    return this.appointmentsService.getPublicTracker(id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.DOCTOR, Role.RECEPTIONIST)
  @Post('walk-in')
  walkIn(@CurrentUser() user: AuthUser, @Body() dto: WalkInAppointmentDto) {
    return this.appointmentsService.createWalkIn(user, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.DOCTOR, Role.RECEPTIONIST)
  @Get('queue')
  queue(
    @CurrentUser() user: AuthUser,
    @Query('doctorId') doctorId?: string,
    @Query('date') date?: string,
  ) {
    return this.appointmentsService.getQueueBoard(user, doctorId, date);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.DOCTOR, Role.RECEPTIONIST)
  @Post('call-next')
  callNext(@CurrentUser() user: AuthUser, @Body() dto: CallNextDto) {
    return this.appointmentsService.callNext(user, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.DOCTOR, Role.RECEPTIONIST)
  @Post('delay')
  addDelay(@CurrentUser() user: AuthUser, @Body() dto: AddDelayDto) {
    return this.appointmentsService.addDelay(user, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.DOCTOR, Role.RECEPTIONIST)
  @Patch(':id/status')
  updateStatus(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: UpdateStatusDto,
  ) {
    return this.appointmentsService.updateStatus(user, id, dto.status);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.DOCTOR, Role.RECEPTIONIST)
  @Patch(':id/payment')
  updatePayment(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: UpdatePaymentStatusDto,
  ) {
    return this.appointmentsService.updatePaymentStatus(user, id, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.DOCTOR, Role.RECEPTIONIST)
  @Post('reorder')
  reorderQueue(@CurrentUser() user: AuthUser, @Body() dto: ReorderQueueDto) {
    return this.appointmentsService.reorderQueue(user, dto);
  }
}
