import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import {
  UpdateClinicBrandingDto,
  UpdateClinicDomainDto,
  UpdateClinicProfileDto,
  assertValidSlug,
  mergeClinicBranding,
  normalizeCustomDomain,
} from '../common/clinic-config';
import { Role } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import { WhatsAppService } from '../whatsapp/whatsapp.service';
import {
  AddDoctorAdminDto,
  AddStaffAdminDto,
  CreateClinicOnboardingDto,
  UpdateDoctorAdminDto,
  UpdateStaffAdminDto,
} from './admin.dto';

@Injectable()
export class AdminService {
  constructor(
    private prisma: PrismaService,
    private storage: StorageService,
    private whatsapp: WhatsAppService,
  ) {}

  async getStats() {
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    const [totalClinics, verifiedClinics, totalDoctors, todayAppointments, whatsappAgg] =
      await Promise.all([
        this.prisma.clinic.count(),
        this.prisma.clinic.count({ where: { isVerified: true } }),
        this.prisma.doctor.count(),
        this.prisma.appointment.count({ where: { appointmentDate: today } }),
        this.prisma.clinic.aggregate({
          _sum: { whatsappUsed: true, whatsappQuota: true },
        }),
      ]);

    return {
      totalClinics,
      verifiedClinics,
      totalDoctors,
      todayAppointments,
      whatsappUsed: whatsappAgg._sum.whatsappUsed ?? 0,
      whatsappQuota: whatsappAgg._sum.whatsappQuota ?? 0,
    };
  }

  async listClinics() {
    const clinics = await this.prisma.clinic.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        doctors: {
          include: {
            user: { select: { id: true, name: true, phone: true } },
          },
        },
        staff: {
          where: { role: Role.RECEPTIONIST },
          select: { id: true, name: true, phone: true },
        },
        _count: { select: { appointments: true, invoices: true } },
      },
    });
    return clinics.map((c) => ({
      ...c,
      branding: mergeClinicBranding(c.branding, {}),
    }));
  }

  async onboardClinic(dto: CreateClinicOnboardingDto) {
    const cleanSlug = assertValidSlug(dto.slug);
    const existingSlug = await this.prisma.clinic.findUnique({ where: { slug: cleanSlug } });
    if (existingSlug) {
      throw new ConflictException(`Clinic subdomain "${cleanSlug}" is already taken`);
    }

    const existingPhones = await this.prisma.user.findMany({
      where: { phone: { in: [dto.doctorPhone, dto.receptionistPhone] } },
      select: { phone: true },
    });
    if (existingPhones.length > 0) {
      throw new ConflictException(
        `Phone already registered: ${existingPhones.map((u) => u.phone).join(', ')}`,
      );
    }

    const [doctorHash, receptionistHash] = await Promise.all([
      bcrypt.hash(dto.doctorPassword, 10),
      bcrypt.hash(dto.receptionistPassword, 10),
    ]);

    return this.prisma.$transaction(async (tx) => {
      const clinic = await tx.clinic.create({
        data: {
          name: dto.clinicName.trim(),
          slug: cleanSlug,
          locality: dto.locality.trim(),
          city: dto.city?.trim() || 'Patna',
          address: dto.address.trim(),
          phone: dto.clinicPhone?.trim() || dto.receptionistPhone,
          timings: dto.timings?.trim() || '10:00 AM - 2:00 PM, 5:00 PM - 8:00 PM',
          isVerified: dto.isVerified ?? true,
          isActive: true,
        },
      });

      const doctorUser = await tx.user.create({
        data: {
          name: dto.doctorName.trim(),
          phone: dto.doctorPhone,
          passwordHash: doctorHash,
          role: Role.DOCTOR,
          clinicId: clinic.id,
        },
      });

      const doctor = await tx.doctor.create({
        data: {
          userId: doctorUser.id,
          clinicId: clinic.id,
          specialty: dto.specialty.trim(),
          qualification: dto.qualification.trim(),
          registrationNo: dto.registrationNo.trim(),
          consultationFee: dto.consultationFee ?? 500,
          avgConsultMins: dto.avgConsultMins ?? 10,
          timings: clinic.timings,
        },
      });

      const receptionist = await tx.user.create({
        data: {
          name: dto.receptionistName.trim(),
          phone: dto.receptionistPhone,
          passwordHash: receptionistHash,
          role: Role.RECEPTIONIST,
          clinicId: clinic.id,
        },
        select: { id: true, name: true, phone: true, role: true },
      });

      return { clinic, doctor: { ...doctor, user: { id: doctorUser.id, name: doctorUser.name, phone: doctorUser.phone } }, receptionist };
    });
  }

  async toggleVerify(id: string) {
    const clinic = await this.prisma.clinic.findUnique({ where: { id } });
    if (!clinic) throw new NotFoundException('Clinic not found');
    return this.prisma.clinic.update({
      where: { id },
      data: { isVerified: !clinic.isVerified },
    });
  }

  async toggleActive(id: string) {
    const clinic = await this.prisma.clinic.findUnique({ where: { id } });
    if (!clinic) throw new NotFoundException('Clinic not found');
    return this.prisma.clinic.update({
      where: { id },
      data: { isActive: !clinic.isActive },
    });
  }

  async updateClinicDomain(id: string, dto: UpdateClinicDomainDto) {
    const clinic = await this.prisma.clinic.findUnique({ where: { id } });
    if (!clinic) throw new NotFoundException('Clinic not found');

    const nextSlug = dto.slug ? assertValidSlug(dto.slug) : clinic.slug;
    if (nextSlug !== clinic.slug) {
      const existingSlug = await this.prisma.clinic.findFirst({
        where: { slug: nextSlug, NOT: { id } },
        select: { id: true },
      });
      if (existingSlug) {
        throw new ConflictException(`Subdomain "${nextSlug}" is already taken`);
      }
    }

    const nextCustomDomain =
      dto.customDomain === undefined
        ? clinic.customDomain
        : normalizeCustomDomain(dto.customDomain);

    if (nextCustomDomain && nextCustomDomain !== clinic.customDomain) {
      const existingDomain = await this.prisma.clinic.findFirst({
        where: { customDomain: nextCustomDomain, NOT: { id } },
        select: { id: true },
      });
      if (existingDomain) {
        throw new ConflictException(
          `Custom domain "${nextCustomDomain}" is already assigned to another clinic`,
        );
      }
    }

    const domainChanged = nextCustomDomain !== clinic.customDomain;

    return this.prisma.clinic.update({
      where: { id },
      data: {
        slug: nextSlug,
        customDomain: nextCustomDomain,
        customDomainVerified:
          dto.customDomainVerified !== undefined
            ? dto.customDomainVerified && Boolean(nextCustomDomain)
            : domainChanged
              ? false
              : clinic.customDomainVerified,
      },
    });
  }

  async updateClinicBranding(id: string, dto: UpdateClinicBrandingDto) {
    const clinic = await this.prisma.clinic.findUnique({
      where: { id },
      select: { id: true, branding: true },
    });
    if (!clinic) throw new NotFoundException('Clinic not found');

    const nextBranding = mergeClinicBranding(clinic.branding, dto);

    const updated = await this.prisma.clinic.update({
      where: { id },
      data: { branding: nextBranding as any },
    });

    return {
      ...updated,
      branding: nextBranding,
    };
  }

  async updateClinicProfile(id: string, dto: UpdateClinicProfileDto) {
    const clinic = await this.prisma.clinic.findUnique({ where: { id }, select: { id: true } });
    if (!clinic) throw new NotFoundException('Clinic not found');

    const updated = await this.prisma.clinic.update({
      where: { id },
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
    });

    return {
      ...updated,
      branding: mergeClinicBranding(updated.branding, {}),
    };
  }

  async uploadClinicAsset(id: string, file: Express.Multer.File, kind = 'logo') {
    const clinic = await this.prisma.clinic.findUnique({ where: { id }, select: { id: true } });
    if (!clinic) throw new NotFoundException('Clinic not found');
    if (!file) throw new BadRequestException('Image file is required');

    const allowedMimeTypes = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
    if (file.mimetype && !allowedMimeTypes.has(file.mimetype.toLowerCase())) {
      throw new BadRequestException('Only JPG, PNG, or WebP images are allowed');
    }

    const safeKind = ['logo', 'banner', 'bill-bg'].includes(kind) ? kind : 'asset';
    const rawExt = (file.originalname.split('.').pop() || 'png')
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '');
    const ext = ['jpg', 'jpeg', 'png', 'webp'].includes(rawExt) ? rawExt : 'png';
    const key = `clinics/${id}/${safeKind}_${Date.now()}.${ext}`;

    const url = await this.storage.uploadBuffer(key, file.buffer, file.mimetype || 'image/png');
    return { url, kind: safeKind };
  }

  async addDoctor(clinicId: string, dto: AddDoctorAdminDto) {
    const clinic = await this.prisma.clinic.findUnique({ where: { id: clinicId } });
    if (!clinic) throw new NotFoundException('Clinic not found');

    const existing = await this.prisma.user.findUnique({
      where: { phone: dto.phone },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictException(`Phone "${dto.phone}" is already registered`);
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);

    return this.prisma.$transaction(async (tx) => {
      const doctorUser = await tx.user.create({
        data: {
          name: dto.name.trim(),
          phone: dto.phone.trim(),
          passwordHash,
          role: Role.DOCTOR,
          clinicId: clinic.id,
        },
      });

      return tx.doctor.create({
        data: {
          userId: doctorUser.id,
          clinicId: clinic.id,
          specialty: dto.specialty.trim(),
          qualification: dto.qualification.trim(),
          registrationNo: dto.registrationNo.trim(),
          consultationFee: dto.consultationFee ?? 500,
          avgConsultMins: dto.avgConsultMins ?? 10,
          timings: dto.timings?.trim() || clinic.timings,
        },
        include: {
          user: { select: { id: true, name: true, phone: true } },
        },
      });
    });
  }

  async updateDoctor(clinicId: string, doctorId: string, dto: UpdateDoctorAdminDto) {
    const doctor = await this.prisma.doctor.findFirst({
      where: { id: doctorId, clinicId },
      include: { user: true },
    });
    if (!doctor) throw new NotFoundException('Doctor not found in this clinic');

    if (dto.phone && dto.phone !== doctor.user.phone) {
      const existing = await this.prisma.user.findFirst({
        where: { phone: dto.phone, NOT: { id: doctor.userId } },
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

    return this.prisma.$transaction(async (tx) => {
      if (dto.name !== undefined || dto.phone !== undefined || passwordHash) {
        await tx.user.update({
          where: { id: doctor.userId },
          data: {
            ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
            ...(dto.phone !== undefined ? { phone: dto.phone.trim() } : {}),
            ...(passwordHash ? { passwordHash } : {}),
          },
        });
      }

      return tx.doctor.update({
        where: { id: doctor.id },
        data: {
          ...(dto.specialty !== undefined ? { specialty: dto.specialty.trim() } : {}),
          ...(dto.qualification !== undefined ? { qualification: dto.qualification.trim() } : {}),
          ...(dto.registrationNo !== undefined
            ? { registrationNo: dto.registrationNo.trim() }
            : {}),
          ...(dto.consultationFee !== undefined ? { consultationFee: dto.consultationFee } : {}),
          ...(dto.avgConsultMins !== undefined ? { avgConsultMins: dto.avgConsultMins } : {}),
        },
        include: {
          user: { select: { id: true, name: true, phone: true } },
        },
      });
    });
  }

  async addStaff(clinicId: string, dto: AddStaffAdminDto) {
    const clinic = await this.prisma.clinic.findUnique({ where: { id: clinicId } });
    if (!clinic) throw new NotFoundException('Clinic not found');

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
        clinicId: clinic.id,
      },
      select: { id: true, name: true, phone: true, role: true, clinicId: true, createdAt: true },
    });
  }

  async updateStaff(clinicId: string, userId: string, dto: UpdateStaffAdminDto) {
    const staff = await this.prisma.user.findFirst({
      where: { id: userId, clinicId, role: Role.RECEPTIONIST },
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
      select: { id: true, name: true, phone: true, role: true },
    });
  }

  async listWhatsAppLogs() {
    return this.prisma.whatsAppLog.findMany({
      take: 50,
      orderBy: { createdAt: 'desc' },
      include: {
        clinic: { select: { id: true, name: true, slug: true } },
      },
    });
  }

  async retryWhatsAppLog(id: string) {
    const log = await this.prisma.whatsAppLog.findUnique({ where: { id } });
    if (!log) throw new NotFoundException('WhatsApp log entry not found');

    const payload = (log.payload || {}) as { bodyParams?: string[] };
    return this.whatsapp.sendTemplate(
      log.clinicId,
      log.recipient,
      log.templateName,
      payload.bodyParams || [],
      log.id,
    );
  }
}
