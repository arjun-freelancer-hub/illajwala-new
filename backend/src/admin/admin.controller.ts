import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Role } from '../generated/prisma/client';
import {
  UpdateClinicBrandingDto,
  UpdateClinicDomainDto,
  UpdateClinicProfileDto,
} from '../common/clinic-config';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import {
  AddDoctorAdminDto,
  AddStaffAdminDto,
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

  @Patch('clinics/:id/profile')
  updateClinicProfile(@Param('id') id: string, @Body() dto: UpdateClinicProfileDto) {
    return this.adminService.updateClinicProfile(id, dto);
  }

  @Post('clinics/:id/upload-asset')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 5 * 1024 * 1024 },
    }),
  )
  uploadClinicAsset(
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File,
    @Query('kind') kind?: string,
  ) {
    return this.adminService.uploadClinicAsset(id, file, kind);
  }

  @Post('clinics/:clinicId/doctors')
  addDoctor(@Param('clinicId') clinicId: string, @Body() dto: AddDoctorAdminDto) {
    return this.adminService.addDoctor(clinicId, dto);
  }

  @Patch('clinics/:clinicId/doctors/:doctorId')
  updateDoctor(
    @Param('clinicId') clinicId: string,
    @Param('doctorId') doctorId: string,
    @Body() dto: UpdateDoctorAdminDto,
  ) {
    return this.adminService.updateDoctor(clinicId, doctorId, dto);
  }

  @Post('clinics/:clinicId/staff')
  addStaff(@Param('clinicId') clinicId: string, @Body() dto: AddStaffAdminDto) {
    return this.adminService.addStaff(clinicId, dto);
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
