import { Body, Controller, Get, Param, Patch, Query, UseGuards } from '@nestjs/common';
import { Role } from '../generated/prisma/client';
import {
  UpdateClinicBrandingDto,
  UpdateClinicDomainDto,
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
