import {
  Body,
  Controller,
  Delete,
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
import { AddStaffAdminDto, UpdateStaffAdminDto } from '../admin/admin.dto';
import {
  UpdateClinicBrandingDto,
  UpdateClinicDomainDto,
  UpdateClinicProfileDto,
} from '../common/clinic-config';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { ClinicsService } from './clinics.service';

@Controller()
export class ClinicsController {
  constructor(private readonly clinicsService: ClinicsService) {}

  @Get('clinics/by-domain')
  resolveByDomain(@Query('host') host?: string) {
    return this.clinicsService.resolveClinicByDomain(host || '');
  }

  @Get('clinics/me/settings')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.DOCTOR, Role.RECEPTIONIST)
  getMySettings(@CurrentUser() user: AuthUser) {
    return this.clinicsService.getStaffClinicSettings(user);
  }

  @Patch('clinics/me/domain')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.DOCTOR, Role.RECEPTIONIST)
  updateMyDomain(@CurrentUser() user: AuthUser, @Body() dto: UpdateClinicDomainDto) {
    return this.clinicsService.updateStaffClinicDomain(user, dto);
  }

  @Patch('clinics/me/branding')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.DOCTOR, Role.RECEPTIONIST)
  updateMyBranding(@CurrentUser() user: AuthUser, @Body() dto: UpdateClinicBrandingDto) {
    return this.clinicsService.updateStaffClinicBranding(user, dto);
  }

  @Patch('clinics/me/profile')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.DOCTOR, Role.RECEPTIONIST)
  updateMyProfile(@CurrentUser() user: AuthUser, @Body() dto: UpdateClinicProfileDto) {
    return this.clinicsService.updateStaffClinicProfile(user, dto);
  }

  @Post('clinics/me/upload-asset')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.DOCTOR, Role.RECEPTIONIST)
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 5 * 1024 * 1024 },
    }),
  )
  uploadClinicAsset(
    @CurrentUser() user: AuthUser,
    @UploadedFile() file: Express.Multer.File,
    @Query('kind') kind?: string,
  ) {
    return this.clinicsService.uploadStaffClinicAsset(user, file, kind);
  }

  @Get('clinics/me/staff')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.DOCTOR, Role.RECEPTIONIST)
  listMyStaff(@CurrentUser() user: AuthUser) {
    return this.clinicsService.listStaffMembers(user);
  }

  @Post('clinics/me/staff')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.DOCTOR, Role.RECEPTIONIST)
  addMyStaff(@CurrentUser() user: AuthUser, @Body() dto: AddStaffAdminDto) {
    return this.clinicsService.addStaffMember(user, dto);
  }

  @Patch('clinics/me/staff/:userId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.DOCTOR, Role.RECEPTIONIST)
  updateMyStaff(
    @CurrentUser() user: AuthUser,
    @Param('userId') userId: string,
    @Body() dto: UpdateStaffAdminDto,
  ) {
    return this.clinicsService.updateStaffMember(user, userId, dto);
  }

  @Delete('clinics/me/staff/:userId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.DOCTOR, Role.RECEPTIONIST)
  removeMyStaff(@CurrentUser() user: AuthUser, @Param('userId') userId: string) {
    return this.clinicsService.removeStaffMember(user, userId);
  }

  @Get('clinics/:slug')
  getPublicClinic(@Param('slug') slug: string) {
    return this.clinicsService.getPublicClinicBySlug(slug);
  }

  @Get('doctors/filters')
  getDoctorFilters(@Query('city') city?: string) {
    return this.clinicsService.getDoctorFilters(city);
  }

  @Get('doctors')
  searchDoctors(
    @Query('city') city?: string,
    @Query('locality') locality?: string,
    @Query('specialty') specialty?: string,
    @Query('q') q?: string,
  ) {
    return this.clinicsService.searchVerifiedDoctors({ city, locality, specialty, q });
  }
}
