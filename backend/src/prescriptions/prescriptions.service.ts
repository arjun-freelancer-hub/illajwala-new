import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuthUser } from '../common/decorators/current-user.decorator';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import { WhatsAppService } from '../whatsapp/whatsapp.service';
import { DigitalPrescriptionDto } from './prescriptions.dto';

@Injectable()
export class PrescriptionsService {
  constructor(
    private prisma: PrismaService,
    private storage: StorageService,
    private whatsapp: WhatsAppService,
  ) {}

  async uploadRxPhoto(
    user: AuthUser,
    appointmentId: string,
    file: Express.Multer.File,
    notes?: string,
  ) {
    if (!user.clinicId) {
      throw new ForbiddenException('Staff user must belong to a clinic');
    }
    if (!appointmentId || !appointmentId.trim()) {
      throw new BadRequestException('appointmentId is required');
    }
    if (!file) {
      throw new BadRequestException('Prescription photo file is required');
    }

    const allowedMimeTypes = new Set([
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/webp',
      'image/heic',
      'image/heif',
    ]);
    if (file.mimetype && !allowedMimeTypes.has(file.mimetype.toLowerCase())) {
      throw new BadRequestException('Only image files (JPG, PNG, WebP, HEIC) are allowed for prescriptions');
    }

    const appt = await this.prisma.appointment.findUnique({
      where: { id: appointmentId.trim() },
      include: { clinic: true, invoice: true },
    });
    if (!appt) throw new NotFoundException('Appointment not found');
    if (appt.clinicId !== user.clinicId) {
      throw new ForbiddenException('Tenant isolation violation');
    }

    const rawExt = (file.originalname.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
    const ext = ['jpg', 'jpeg', 'png', 'webp', 'heic', 'heif'].includes(rawExt) ? rawExt : 'jpg';
    const key = `prescriptions/${appt.clinicId}/${appt.id}_${Date.now()}.${ext}`;
    const imageUrl = await this.storage.uploadImage(
      key,
      file.buffer,
      file.mimetype || 'image/jpeg',
      file.originalname,
    );

    const prescription = await this.prisma.prescription.upsert({
      where: { appointmentId: appt.id },
      create: {
        appointmentId: appt.id,
        imageUrl,
        notes: notes?.trim() || null,
      },
      update: {
        imageUrl,
        ...(notes ? { notes: notes.trim() } : {}),
      },
    });

    const appUrl = (process.env.PUBLIC_APP_URL || 'http://localhost:3000').replace(/\/+$/, '');
    this.whatsapp.dispatchTemplateAsync(
      appt.clinicId,
      appt.patientPhone,
      'visit_summary',
      [
        appt.patientName,
        appt.clinic.name,
        appt.invoice ? `Rs. ${appt.invoice.amount}` : 'Consultation',
        appt.invoice?.pdfUrl || `${appUrl}/track/${appt.id}`,
        imageUrl,
      ],
    );

    return prescription;
  }

  async saveDigitalRx(user: AuthUser, dto: DigitalPrescriptionDto) {
    if (!user.clinicId) {
      throw new ForbiddenException('Staff user must belong to a clinic');
    }

    const appt = await this.prisma.appointment.findUnique({
      where: { id: dto.appointmentId },
      include: { clinic: true, invoice: true },
    });
    if (!appt) throw new NotFoundException('Appointment not found');
    if (appt.clinicId !== user.clinicId) {
      throw new ForbiddenException('Tenant isolation violation');
    }

    const prescription = await this.prisma.prescription.upsert({
      where: { appointmentId: appt.id },
      create: {
        appointmentId: appt.id,
        diagnosis: dto.diagnosis?.trim() || null,
        medicines: (dto.medicines || []) as any,
        notes: dto.notes?.trim() || null,
        followUpDate: dto.followUpDate ? new Date(dto.followUpDate) : null,
      },
      update: {
        diagnosis: dto.diagnosis?.trim() || null,
        medicines: (dto.medicines || []) as any,
        notes: dto.notes?.trim() || null,
        followUpDate: dto.followUpDate ? new Date(dto.followUpDate) : null,
      },
    });

    const appUrl = (process.env.PUBLIC_APP_URL || 'http://localhost:3000').replace(/\/+$/, '');
    const trackerUrl = `${appUrl}/track/${appt.id}`;
    this.whatsapp.dispatchTemplateAsync(
      appt.clinicId,
      appt.patientPhone,
      'visit_summary',
      [
        appt.patientName,
        appt.clinic.name,
        appt.invoice ? `Rs. ${appt.invoice.amount}` : 'Consultation',
        appt.invoice?.pdfUrl || trackerUrl,
        prescription.imageUrl || trackerUrl,
      ],
    );

    return prescription;
  }
}
