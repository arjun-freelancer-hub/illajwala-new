import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { Role } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuthUser } from '../common/decorators/current-user.decorator';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  async loginStaffOrAdmin(phone: string, password: string) {
    const cleanPhone = phone.replace(/\D/g, '').slice(-10);
    const user = await this.prisma.user.findUnique({
      where: { phone: cleanPhone },
      include: { doctor: true, clinic: true },
    });

    if (!user || !user.passwordHash) {
      throw new UnauthorizedException('Invalid phone or password');
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      throw new UnauthorizedException('Invalid phone or password');
    }

    if (user.clinic && !user.clinic.isActive && user.role !== Role.SUPER_ADMIN) {
      throw new UnauthorizedException('Clinic account is currently inactive');
    }

    const payload: AuthUser = {
      userId: user.id,
      phone: user.phone,
      name: user.name,
      role: user.role,
      clinicId: user.clinicId,
      doctorId: user.doctor?.id ?? null,
    };

    return {
      accessToken: this.jwtService.sign(payload),
      user: {
        ...payload,
        clinicName: user.clinic?.name ?? null,
        clinicSlug: user.clinic?.slug ?? null,
      },
    };
  }

  async requestPatientOtp(phone: string, name?: string) {
    const cleanPhone = phone.replace(/\D/g, '').slice(-10);
    const otp = String(Math.floor(100000 + Math.random() * 900000));
    const otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);

    const existing = await this.prisma.user.findUnique({ where: { phone: cleanPhone } });
    if (existing) {
      await this.prisma.user.update({
        where: { id: existing.id },
        data: { otpCode: otp, otpExpiresAt },
      });
    } else {
      await this.prisma.user.create({
        data: {
          phone: cleanPhone,
          name: name?.trim() || `Patient ${cleanPhone.slice(-4)}`,
          role: Role.PATIENT,
          otpCode: otp,
          otpExpiresAt,
        },
      });
    }

    this.logger.log(`[OTP] Patient ${cleanPhone} OTP=${otp}`);

    return {
      message: 'OTP sent to your WhatsApp/SMS number',
      ...(process.env.NODE_ENV !== 'production' ? { devOtp: otp } : {}),
    };
  }

  async verifyPatientOtp(phone: string, otp: string) {
    const cleanPhone = phone.replace(/\D/g, '').slice(-10);
    const user = await this.prisma.user.findUnique({
      where: { phone: cleanPhone },
      include: { doctor: true },
    });

    if (!user || !user.otpCode || !user.otpExpiresAt) {
      throw new UnauthorizedException('Please request an OTP first');
    }
    if (user.otpCode !== otp || user.otpExpiresAt < new Date()) {
      throw new UnauthorizedException('Invalid or expired OTP');
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: { otpCode: null, otpExpiresAt: null },
    });

    const payload: AuthUser = {
      userId: user.id,
      phone: user.phone,
      name: user.name,
      role: user.role,
      clinicId: user.clinicId,
      doctorId: user.doctor?.id ?? null,
    };

    return {
      accessToken: this.jwtService.sign(payload),
      user: payload,
    };
  }

  async getProfile(userId: string) {
    return this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        phone: true,
        name: true,
        role: true,
        clinicId: true,
        clinic: {
          select: { id: true, name: true, slug: true, locality: true, city: true, isVerified: true },
        },
        doctor: {
          select: {
            id: true,
            specialty: true,
            qualification: true,
            consultationFee: true,
            avgConsultMins: true,
            delayMinutes: true,
          },
        },
      },
    });
  }
}
