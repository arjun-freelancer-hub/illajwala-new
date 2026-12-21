import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { Role } from '../generated/prisma/client';
import {
  UpdateClinicBrandingDto,
  UpdateClinicDomainDto,
} from '../common/clinic-config';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import {
  CreateClinicOnboardingDto,
  UpdateDoctorAdminDto,
  UpdateStaffAdminDto,
} from './admin.dto';
import { AdminService } from './admin.service';

@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.SUPER_ADMIN)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('stats')
  getStats() {
    return this.adminService.getStats();
  }

  @Get('clinics')
  listClinics() {
    return this.adminService.listClinics();
  }

  @Post('clinics')
  onboardClinic(@Body() dto: CreateClinicOnboardingDto) {
    return this.adminService.onboardClinic(dto);
  }

  @Patch('clinics/:id/verify')
  toggleVerify(@Param('id') id: string) {
    return this.adminService.toggleVerify(id);
  }

  @Patch('clinics/:id/toggle-active')
  toggleActive(@Param('id') id: string) {
    return this.adminService.toggleActive(id);
  }

  @Patch('clinics/:id/domain')
  updateClinicDomain(@Param('id') id: string, @Body() dto: UpdateClinicDomainDto) {
    return this.adminService.updateClinicDomain(id, dto);
  }

  @Patch('clinics/:id/branding')
  updateClinicBranding(@Param('id') id: string, @Body() dto: UpdateClinicBrandingDto) {
    return this.adminService.updateClinicBranding(id, dto);
  }

  @Patch('clinics/:clinicId/doctors/:doctorId')
  updateDoctor(
    @Param('clinicId') clinicId: string,
    @Param('doctorId') doctorId: string,
    @Body() dto: UpdateDoctorAdminDto,
  ) {
    return this.adminService.updateDoctor(clinicId, doctorId, dto);
  }

  @Patch('clinics/:clinicId/staff/:userId')
  updateStaff(
    @Param('clinicId') clinicId: string,
    @Param('userId') userId: string,
    @Body() dto: UpdateStaffAdminDto,
  ) {
    return this.adminService.updateStaff(clinicId, userId, dto);
  }

  @Get('whatsapp-logs')
  listWhatsAppLogs() {
    return this.adminService.listWhatsAppLogs();
  }

  @Post('whatsapp-logs/:id/retry')
  retryWhatsAppLog(@Param('id') id: string) {
    return this.adminService.retryWhatsAppLog(id);
  }
}
