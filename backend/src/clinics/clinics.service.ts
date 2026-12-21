import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { Role } from '../generated/prisma/client';
import { AddStaffAdminDto, UpdateStaffAdminDto } from '../admin/admin.dto';
import {
  DEFAULT_CLINIC_BRANDING,
  UpdateClinicBrandingDto,
  UpdateClinicDomainDto,
  UpdateClinicProfileDto,
  mergeClinicBranding,
  normalizeCustomDomain,
} from '../common/clinic-config';
import { AuthUser } from '../common/decorators/current-user.decorator';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';

@Injectable()
export class ClinicsService {
  constructor(
    private prisma: PrismaService,
    private storage: StorageService,
  ) {}

  async resolveClinicByDomain(rawHost: string) {
    const cleanHost = (rawHost || '')
      .toLowerCase()
      .trim()
      .replace(/^https?:\/\//, '')
      .replace(/\/.*$/, '')
      .replace(/:\d+$/, '')
      .replace(/^www\./, '');

    if (!cleanHost) {
      throw new BadRequestException('host query parameter is required');
    }

    const clinic = await this.prisma.clinic.findFirst({
      where: {
        customDomain: cleanHost,
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        slug: true,
        customDomain: true,
        customDomainVerified: true,
      },
    });

    if (!clinic) {
      throw new NotFoundException(`No active clinic configured for domain "${cleanHost}"`);
    }

    return clinic;
  }

  async getStaffClinicSettings(user: AuthUser) {
    if (!user.clinicId) {
      throw new ForbiddenException('Staff user must belong to a clinic');
    }

    const clinic = await this.prisma.clinic.findUnique({
      where: { id: user.clinicId },
      select: {
        id: true,
        name: true,
        slug: true,
        customDomain: true,
        customDomainVerified: true,
        branding: true,
        locality: true,
        city: true,
        address: true,
        phone: true,
        timings: true,
        isVerified: true,
      },
    });

    if (!clinic) {
      throw new NotFoundException('Clinic not found');
    }

    return {
      ...clinic,
      branding: mergeClinicBranding(clinic.branding, {}),
    };
  }

  async updateStaffClinicDomain(user: AuthUser, dto: UpdateClinicDomainDto) {
    if (!user.clinicId) {
      throw new ForbiddenException('Staff user must belong to a clinic');
    }

    const clinic = await this.prisma.clinic.findUnique({ where: { id: user.clinicId } });
    if (!clinic) throw new NotFoundException('Clinic not found');

    const normalizedDomain =
      dto.customDomain === undefined
        ? clinic.customDomain
        : normalizeCustomDomain(dto.customDomain);

    if (normalizedDomain && normalizedDomain !== clinic.customDomain) {
      const existing = await this.prisma.clinic.findFirst({
        where: { customDomain: normalizedDomain, NOT: { id: clinic.id } },
        select: { id: true },
      });
      if (existing) {
        throw new ConflictException(`Domain "${normalizedDomain}" is already used by another clinic`);
      }
    }

    const domainChanged = normalizedDomain !== clinic.customDomain;

    const updated = await this.prisma.clinic.update({
      where: { id: clinic.id },
      data: {
        customDomain: normalizedDomain,
        customDomainVerified: domainChanged ? false : clinic.customDomainVerified,
      },
      select: {
        id: true,
        name: true,
        slug: true,
        customDomain: true,
        customDomainVerified: true,
        branding: true,
      },
    });

    return {
      ...updated,
      branding: mergeClinicBranding(updated.branding, {}),
    };
  }

  async updateStaffClinicBranding(user: AuthUser, dto: UpdateClinicBrandingDto) {
    if (!user.clinicId) {
      throw new ForbiddenException('Staff user must belong to a clinic');
    }

    const clinic = await this.prisma.clinic.findUnique({
      where: { id: user.clinicId },
      select: { id: true, branding: true },
    });
    if (!clinic) throw new NotFoundException('Clinic not found');

    const nextBranding = mergeClinicBranding(clinic.branding, dto);

    const updated = await this.prisma.clinic.update({
      where: { id: clinic.id },
      data: { branding: nextBranding as any },
      select: {
        id: true,
        name: true,
        slug: true,
        customDomain: true,
        customDomainVerified: true,
        branding: true,
      },
    });

    return {
      ...updated,
      branding: nextBranding,
    };
  }

  async updateStaffClinicProfile(user: AuthUser, dto: UpdateClinicProfileDto) {
    if (!user.clinicId) {
      throw new ForbiddenException('Staff user must belong to a clinic');
    }

    const updated = await this.prisma.clinic.update({
      where: { id: user.clinicId },
      data: {
        ...(dto.name !== undefined && dto.name.trim() ? { name: dto.name.trim() } : {}),
        ...(dto.address !== undefined && dto.address.trim() ? { address: dto.address.trim() } : {}),
        ...(dto.locality !== undefined && dto.locality.trim()
          ? { locality: dto.locality.trim() }
          : {}),
        ...(dto.city !== undefined && dto.city.trim() ? { city: dto.city.trim() } : {}),
        ...(dto.phone !== undefined ? { phone: dto.phone.trim() || null } : {}),
        ...(dto.timings !== undefined && dto.timings.trim()
          ? { timings: dto.timings.trim() }
          : {}),
      },
      select: {
        id: true,
        name: true,
        slug: true,
        customDomain: true,
        customDomainVerified: true,
        branding: true,
        locality: true,
        city: true,
        address: true,
        phone: true,
        timings: true,
        isVerified: true,
      },
    });

    return {
      ...updated,
      branding: mergeClinicBranding(updated.branding, {}),
    };
  }

  async uploadStaffClinicAsset(
    user: AuthUser,
    file: Express.Multer.File,
    kind = 'logo',
  ) {
    if (!user.clinicId) {
      throw new ForbiddenException('Staff user must belong to a clinic');
    }
    if (!file) {
      throw new BadRequestException('Image file is required');
    }

    const allowedMimeTypes = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
    if (file.mimetype && !allowedMimeTypes.has(file.mimetype.toLowerCase())) {
      throw new BadRequestException('Only JPG, PNG, or WebP images are allowed');
    }

    const safeKind = ['logo', 'banner', 'bill-bg'].includes(kind) ? kind : 'asset';
    const rawExt = (file.originalname.split('.').pop() || 'png')
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '');
    const ext = ['jpg', 'jpeg', 'png', 'webp'].includes(rawExt) ? rawExt : 'png';
    const key = `clinics/${user.clinicId}/${safeKind}_${Date.now()}.${ext}`;

    const url = await this.storage.uploadBuffer(key, file.buffer, file.mimetype || 'image/png');
    return { url, kind: safeKind };
  }

  async listStaffMembers(user: AuthUser) {
    if (!user.clinicId) {
      throw new ForbiddenException('Staff user must belong to a clinic');
    }

    return this.prisma.user.findMany({
      where: {
        clinicId: user.clinicId,
        role: Role.RECEPTIONIST,
      },
      select: {
        id: true,
        name: true,
        phone: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  async addStaffMember(user: AuthUser, dto: AddStaffAdminDto) {
    if (!user.clinicId) {
      throw new ForbiddenException('Staff user must belong to a clinic');
    }

    const cleanPhone = dto.phone.trim();
    const existing = await this.prisma.user.findUnique({
      where: { phone: cleanPhone },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictException(`Phone "${cleanPhone}" is already registered`);
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);

    return this.prisma.user.create({
      data: {
        name: dto.name.trim(),
        phone: cleanPhone,
        passwordHash,
        role: Role.RECEPTIONIST,
        clinicId: user.clinicId,
      },
      select: {
        id: true,
        name: true,
        phone: true,
        createdAt: true,
      },
    });
  }

  async updateStaffMember(user: AuthUser, userId: string, dto: UpdateStaffAdminDto) {
    if (!user.clinicId) {
      throw new ForbiddenException('Staff user must belong to a clinic');
    }

    const staff = await this.prisma.user.findFirst({
      where: { id: userId, clinicId: user.clinicId, role: Role.RECEPTIONIST },
    });
    if (!staff) throw new NotFoundException('Staff member not found in this clinic');

    if (dto.phone && dto.phone !== staff.phone) {
      const existing = await this.prisma.user.findFirst({
        where: { phone: dto.phone, NOT: { id: userId } },
        select: { id: true },
      });
      if (existing) {
        throw new ConflictException(`Phone "${dto.phone}" is already registered`);
      }
    }

    const passwordHash =
      dto.password && dto.password.trim().length > 0
        ? await bcrypt.hash(dto.password, 10)
        : undefined;

    return this.prisma.user.update({
      where: { id: staff.id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        ...(dto.phone !== undefined ? { phone: dto.phone.trim() } : {}),
        ...(passwordHash ? { passwordHash } : {}),
      },
      select: {
        id: true,
        name: true,
        phone: true,
        createdAt: true,
      },
    });
  }

  async removeStaffMember(user: AuthUser, userId: string) {
    if (!user.clinicId) {
      throw new ForbiddenException('Staff user must belong to a clinic');
    }
    if (user.userId === userId) {
      throw new BadRequestException('You cannot remove your own active login account');
    }

    const staff = await this.prisma.user.findFirst({
      where: { id: userId, clinicId: user.clinicId, role: Role.RECEPTIONIST },
      select: { id: true },
    });
    if (!staff) throw new NotFoundException('Staff member not found in this clinic');

    await this.prisma.user.delete({ where: { id: staff.id } });
    return { deleted: true, id: staff.id };
  }

  async getPublicClinicBySlug(slug: string) {
    const clinic = await this.prisma.clinic.findUnique({
      where: { slug: slug.toLowerCase().trim() },
      include: {
        doctors: {
          include: {
            user: { select: { name: true, phone: true } },
          },
        },
      },
    });

    if (!clinic || !clinic.isActive) {
      throw new NotFoundException(`Clinic "/${slug}" not found`);
    }

    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    const doctorsWithQueue = await Promise.all(
      clinic.doctors.map(async (doc) => {
        const [waitingCount, activeToken] = await Promise.all([
          this.prisma.appointment.count({
            where: {
              doctorId: doc.id,
              appointmentDate: today,
              status: { in: ['BOOKED', 'CHECKED_IN'] },
            },
          }),
          this.prisma.appointment.findFirst({
            where: {
              doctorId: doc.id,
              appointmentDate: today,
              status: 'IN_CONSULTATION',
            },
            select: { tokenNumber: true },
          }),
        ]);

        return {
          id: doc.id,
          name: doc.user.name,
          specialty: doc.specialty,
          qualification: doc.qualification,
          registrationNo: doc.registrationNo,
          consultationFee: doc.consultationFee,
          avgConsultMins: doc.avgConsultMins,
          timings: doc.timings,
          isAvailable: doc.isAvailable,
          delayMinutes: doc.delayMinutes,
          waitingCount,
          currentToken: activeToken?.tokenNumber ?? 0,
        };
      }),
    );

    return {
      id: clinic.id,
      name: clinic.name,
      slug: clinic.slug,
      customDomain: clinic.customDomain,
      customDomainVerified: clinic.customDomainVerified,
      branding: {
        ...DEFAULT_CLINIC_BRANDING,
        ...mergeClinicBranding(clinic.branding, {}),
      },
      locality: clinic.locality,
      city: clinic.city,
      address: clinic.address,
      phone: clinic.phone,
      timings: clinic.timings,
      isVerified: clinic.isVerified,
      doctors: doctorsWithQueue,
    };
  }

  async getDoctorFilters(city?: string) {
    const clinicWhere = {
      isVerified: true,
      isActive: true,
      ...(city ? { city: { contains: city, mode: 'insensitive' as const } } : {}),
    };

    const [clinics, doctors] = await Promise.all([
      this.prisma.clinic.findMany({
        where: clinicWhere,
        select: { locality: true },
        distinct: ['locality'],
        orderBy: { locality: 'asc' },
      }),
      this.prisma.doctor.findMany({
        where: { clinic: clinicWhere },
        select: { specialty: true },
        distinct: ['specialty'],
        orderBy: { specialty: 'asc' },
      }),
    ]);

    const localities = Array.from(
      new Set(clinics.map((c) => c.locality.trim()).filter(Boolean)),
    ).sort((a, b) => a.localeCompare(b));

    const specialties = Array.from(
      new Set(doctors.map((d) => d.specialty.trim()).filter(Boolean)),
    ).sort((a, b) => a.localeCompare(b));

    return { localities, specialties };
  }

  async searchVerifiedDoctors(filters: {
    city?: string;
    locality?: string;
    specialty?: string;
    q?: string;
  }) {
    const doctors = await this.prisma.doctor.findMany({
      where: {
        clinic: {
          isVerified: true,
          isActive: true,
          ...(filters.city
            ? { city: { contains: filters.city, mode: 'insensitive' } }
            : {}),
          ...(filters.locality
            ? { locality: { contains: filters.locality, mode: 'insensitive' } }
            : {}),
        },
        ...(filters.specialty
          ? { specialty: { contains: filters.specialty, mode: 'insensitive' } }
          : {}),
        ...(filters.q
          ? {
              OR: [
                { specialty: { contains: filters.q, mode: 'insensitive' } },
                { qualification: { contains: filters.q, mode: 'insensitive' } },
                { user: { name: { contains: filters.q, mode: 'insensitive' } } },
                { clinic: { name: { contains: filters.q, mode: 'insensitive' } } },
                { clinic: { locality: { contains: filters.q, mode: 'insensitive' } } },
              ],
            }
          : {}),
      },
      include: {
        user: { select: { name: true } },
        clinic: {
          select: {
            id: true,
            name: true,
            slug: true,
            customDomain: true,
            customDomainVerified: true,
            locality: true,
            city: true,
            address: true,
            timings: true,
            isVerified: true,
          },
        },
      },
      orderBy: { clinic: { name: 'asc' } },
    });

    return doctors.map((d) => ({
      id: d.id,
      name: d.user.name,
      specialty: d.specialty,
      qualification: d.qualification,
      registrationNo: d.registrationNo,
      consultationFee: d.consultationFee,
      avgConsultMins: d.avgConsultMins,
      timings: d.timings,
      isAvailable: d.isAvailable,
      clinic: d.clinic,
    }));
  }
}
