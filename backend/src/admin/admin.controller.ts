import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { Role } from '../generated/prisma/client';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { CreateClinicOnboardingDto } from './admin.dto';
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

  @Get('whatsapp-logs')
  listWhatsAppLogs() {
    return this.adminService.listWhatsAppLogs();
  }

  @Post('whatsapp-logs/:id/retry')
  retryWhatsAppLog(@Param('id') id: string) {
    return this.adminService.retryWhatsAppLog(id);
  }
}
