import { Controller, Get, Param, Query } from '@nestjs/common';
import { ClinicsService } from './clinics.service';

@Controller()
export class ClinicsController {
  constructor(private readonly clinicsService: ClinicsService) {}

  @Get('clinics/:slug')
  getPublicClinic(@Param('slug') slug: string) {
    return this.clinicsService.getPublicClinicBySlug(slug);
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
