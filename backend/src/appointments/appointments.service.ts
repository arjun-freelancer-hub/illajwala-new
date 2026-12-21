import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AppointmentStatus, Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { WhatsAppService } from '../whatsapp/whatsapp.service';
import { QueueGateway } from '../gateway/queue.gateway';
import { AuthUser } from '../common/decorators/current-user.decorator';
import {
  AddDelayDto,
  BookAppointmentDto,
  CallNextDto,
  ReorderQueueDto,
  UpdatePaymentStatusDto,
  WalkInAppointmentDto,
} from './appointments.dto';

@Injectable()
export class AppointmentsService {
  constructor(
    private prisma: PrismaService,
    private whatsapp: WhatsAppService,
    private queueGateway: QueueGateway,
  ) {}

  private normalizeDate(dateStr?: string): { dateObj: Date; isoDate: string } {
    const iso = dateStr && /^\d{4}-\d{2}-\d{2}$/.test(dateStr)
      ? dateStr
      : new Date().toISOString().slice(0, 10);
    return { dateObj: new Date(`${iso}T00:00:00.000Z`), isoDate: iso };
  }

  private async resolveDoctorForStaff(user: AuthUser, requestedDoctorId?: string) {
    if (!user.clinicId) {
      throw new ForbiddenException('Staff user must belong to a clinic');
    }

    if (requestedDoctorId) {
      const doctor = await this.prisma.doctor.findFirst({
        where: { id: requestedDoctorId, clinicId: user.clinicId },
        include: { user: { select: { name: true } }, clinic: true },
      });
      if (!doctor) {
        throw new ForbiddenException('Doctor does not belong to your clinic');
      }
      return doctor;
    }

    if (user.doctorId) {
      const doctor = await this.prisma.doctor.findFirst({
        where: { id: user.doctorId, clinicId: user.clinicId },
        include: { user: { select: { name: true } }, clinic: true },
      });
      if (doctor) return doctor;
    }

    const firstClinicDoctor = await this.prisma.doctor.findFirst({
      where: { clinicId: user.clinicId },
      include: { user: { select: { name: true } }, clinic: true },
    });
    if (!firstClinicDoctor) {
      throw new NotFoundException('No doctor found for this clinic');
    }
    return firstClinicDoctor;
  }

  private async createTokenAtomically(params: {
    clinicId: string;
    doctorId: string;
    patientName: string;
    patientPhone: string;
    patientAge?: number;
    dateObj: Date;
    isWalkIn: boolean;
  }) {
    const maxAttempts = 3;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        return await this.prisma.$transaction(
          async (tx) => {
            const lastAppt = await tx.appointment.findFirst({
              where: {
                doctorId: params.doctorId,
                appointmentDate: params.dateObj,
              },
              orderBy: { tokenNumber: 'desc' },
              select: { tokenNumber: true },
            });

            const nextToken = (lastAppt?.tokenNumber ?? 0) + 1;
            const lastOrderAppt = await tx.appointment.findFirst({
              where: {
                doctorId: params.doctorId,
                appointmentDate: params.dateObj,
              },
              orderBy: { queueOrder: 'desc' },
              select: { queueOrder: true },
            });
            const nextOrder = Math.max(nextToken, (lastOrderAppt?.queueOrder ?? 0) + 1);

            return tx.appointment.create({
              data: {
                clinicId: params.clinicId,
                doctorId: params.doctorId,
                patientName: params.patientName.trim(),
                patientPhone: params.patientPhone.replace(/\D/g, '').slice(-10),
                patientAge: params.patientAge ?? null,
                appointmentDate: params.dateObj,
                tokenNumber: nextToken,
                queueOrder: nextOrder,
                status: params.isWalkIn ? AppointmentStatus.CHECKED_IN : AppointmentStatus.BOOKED,
                isWalkIn: params.isWalkIn,
                checkedInAt: params.isWalkIn ? new Date() : null,
              },
              include: {
                doctor: { include: { user: { select: { name: true } } } },
                clinic: true,
              },
            });
          },
          { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
        );
      } catch (err: any) {
        const isRetryable =
          err?.code === 'P2002' || err?.code === 'P2034';
        if (!isRetryable || attempt === maxAttempts) {
          throw err;
        }
      }
    }

    throw new BadRequestException('Could not allocate token, please try again');
  }

  private async emitRoomSnapshot(doctorId: string, dateObj: Date, isoDate: string) {
    const [active, waitingCount, doctor] = await Promise.all([
      this.prisma.appointment.findFirst({
        where: { doctorId, appointmentDate: dateObj, status: AppointmentStatus.IN_CONSULTATION },
        select: { tokenNumber: true },
      }),
      this.prisma.appointment.count({
        where: {
          doctorId,
          appointmentDate: dateObj,
          status: { in: [AppointmentStatus.BOOKED, AppointmentStatus.CHECKED_IN] },
        },
      }),
      this.prisma.doctor.findUnique({
        where: { id: doctorId },
        select: { delayMinutes: true },
      }),
    ]);

    this.queueGateway.emitQueueUpdate(`${doctorId}_${isoDate}`, {
      doctorId,
      appointmentDate: isoDate,
      currentToken: active?.tokenNumber ?? 0,
      delayMinutes: doctor?.delayMinutes ?? 0,
      totalWaiting: waitingCount,
    });
  }

  async bookToken(dto: BookAppointmentDto) {
    const doctor = await this.prisma.doctor.findFirst({
      where: { id: dto.doctorId, clinicId: dto.clinicId },
      include: { clinic: true },
    });
    if (!doctor || !doctor.clinic.isActive) {
      throw new NotFoundException('Clinic or doctor not available');
    }

    const { dateObj, isoDate } = this.normalizeDate(dto.appointmentDate);

    const appointment = await this.createTokenAtomically({
      clinicId: dto.clinicId,
      doctorId: dto.doctorId,
      patientName: dto.patientName,
      patientPhone: dto.patientPhone,
      patientAge: dto.patientAge,
      dateObj,
      isWalkIn: false,
    });

    const appUrl = (process.env.PUBLIC_APP_URL || 'http://localhost:3000').replace(/\/+$/, '');
    const trackingUrl = `${appUrl}/track/${appointment.id}`;

    // Graceful async WhatsApp dispatch: never blocks HTTP response
    this.whatsapp.dispatchTemplateAsync(
      dto.clinicId,
      appointment.patientPhone,
      'booking_confirmed',
      [
        appointment.patientName,
        appointment.doctor.user.name,
        isoDate,
        String(appointment.tokenNumber),
        trackingUrl,
      ],
    );

    await this.emitRoomSnapshot(dto.doctorId, dateObj, isoDate);

    return {
      ...appointment,
      trackingUrl,
    };
  }

  async createWalkIn(user: AuthUser, dto: WalkInAppointmentDto) {
    const doctor = await this.resolveDoctorForStaff(user, dto.doctorId);
    const { dateObj, isoDate } = this.normalizeDate(dto.appointmentDate);

    const appointment = await this.createTokenAtomically({
      clinicId: doctor.clinicId,
      doctorId: doctor.id,
      patientName: dto.patientName,
      patientPhone: dto.patientPhone,
      patientAge: dto.patientAge,
      dateObj,
      isWalkIn: true,
    });

    const appUrl = (process.env.PUBLIC_APP_URL || 'http://localhost:3000').replace(/\/+$/, '');
    const trackingUrl = `${appUrl}/track/${appointment.id}`;

    this.whatsapp.dispatchTemplateAsync(
      doctor.clinicId,
      appointment.patientPhone,
      'booking_confirmed',
      [
        appointment.patientName,
        doctor.user.name,
        isoDate,
        String(appointment.tokenNumber),
        trackingUrl,
      ],
    );

    await this.emitRoomSnapshot(doctor.id, dateObj, isoDate);

    return { ...appointment, trackingUrl };
  }

  async getQueueBoard(user: AuthUser, doctorId?: string, dateStr?: string) {
    const doctor = await this.resolveDoctorForStaff(user, doctorId);
    const { dateObj, isoDate } = this.normalizeDate(dateStr);

    const [appointments, clinicDoctors] = await Promise.all([
      this.prisma.appointment.findMany({
        where: {
          clinicId: doctor.clinicId,
          doctorId: doctor.id,
          appointmentDate: dateObj,
        },
        orderBy: [{ queueOrder: 'asc' }, { tokenNumber: 'asc' }],
        include: {
          invoice: true,
          prescription: true,
        },
      }),
      this.prisma.doctor.findMany({
        where: { clinicId: doctor.clinicId },
        include: { user: { select: { name: true } } },
        orderBy: { createdAt: 'asc' },
      }),
    ]);

    const waiting = appointments.filter(
      (a) => a.status === AppointmentStatus.BOOKED || a.status === AppointmentStatus.CHECKED_IN,
    );
    const inConsultation = appointments.filter(
      (a) => a.status === AppointmentStatus.IN_CONSULTATION,
    );
    const completed = appointments.filter(
      (a) => a.status === AppointmentStatus.COMPLETED,
    );
    const noShow = appointments.filter(
      (a) => a.status === AppointmentStatus.NO_SHOW,
    );

    return {
      date: isoDate,
      clinic: {
        id: doctor.clinic.id,
        name: doctor.clinic.name,
        slug: doctor.clinic.slug,
        locality: doctor.clinic.locality,
        city: doctor.clinic.city,
        address: doctor.clinic.address,
        phone: doctor.clinic.phone,
        timings: doctor.clinic.timings,
        branding: doctor.clinic.branding,
      },
      doctor: {
        id: doctor.id,
        name: doctor.user.name,
        specialty: doctor.specialty,
        qualification: doctor.qualification,
        consultationFee: doctor.consultationFee,
        avgConsultMins: doctor.avgConsultMins,
        delayMinutes: doctor.delayMinutes,
      },
      clinicDoctors: clinicDoctors.map((d) => ({
        id: d.id,
        name: d.user.name,
        specialty: d.specialty,
        consultationFee: d.consultationFee,
      })),
      waiting,
      inConsultation,
      completed,
      noShow,
      stats: {
        total: appointments.length,
        waiting: waiting.length,
        inConsultation: inConsultation.length,
        completed: completed.length,
        noShow: noShow.length,
      },
    };
  }

  async callNext(user: AuthUser, dto: CallNextDto) {
    const doctor = await this.resolveDoctorForStaff(user, dto.doctorId);
    const { dateObj, isoDate } = this.normalizeDate(dto.appointmentDate);

    // Complete currently active consultation(s)
    await this.prisma.appointment.updateMany({
      where: {
        clinicId: doctor.clinicId,
        doctorId: doctor.id,
        appointmentDate: dateObj,
        status: AppointmentStatus.IN_CONSULTATION,
      },
      data: {
        status: AppointmentStatus.COMPLETED,
        completedAt: new Date(),
      },
    });

    // Advance next waiting patient (respects receptionist's rearranged order)
    const nextPatient = await this.prisma.appointment.findFirst({
      where: {
        clinicId: doctor.clinicId,
        doctorId: doctor.id,
        appointmentDate: dateObj,
        status: { in: [AppointmentStatus.BOOKED, AppointmentStatus.CHECKED_IN] },
      },
      orderBy: [{ queueOrder: 'asc' }, { tokenNumber: 'asc' }],
    });

    if (!nextPatient) {
      await this.emitRoomSnapshot(doctor.id, dateObj, isoDate);
      return { currentToken: 0, remaining: 0, nextPatient: null };
    }

    const updated = await this.prisma.appointment.update({
      where: { id: nextPatient.id },
      data: {
        status: AppointmentStatus.IN_CONSULTATION,
        calledAt: new Date(),
      },
    });

    // Notify patient 3 tokens away asynchronously
    const threeAway = await this.prisma.appointment.findFirst({
      where: {
        clinicId: doctor.clinicId,
        doctorId: doctor.id,
        appointmentDate: dateObj,
        tokenNumber: updated.tokenNumber + 3,
        status: { in: [AppointmentStatus.BOOKED, AppointmentStatus.CHECKED_IN] },
      },
    });

    if (threeAway) {
      this.whatsapp.dispatchTemplateAsync(
        doctor.clinicId,
        threeAway.patientPhone,
        'queue_alert',
        [
          doctor.clinic.name,
          String(updated.tokenNumber),
          String(threeAway.tokenNumber),
        ],
      );
    }

    const remaining = await this.prisma.appointment.count({
      where: {
        clinicId: doctor.clinicId,
        doctorId: doctor.id,
        appointmentDate: dateObj,
        status: { in: [AppointmentStatus.BOOKED, AppointmentStatus.CHECKED_IN] },
      },
    });

    await this.emitRoomSnapshot(doctor.id, dateObj, isoDate);

    return {
      currentToken: updated.tokenNumber,
      remaining,
      nextPatient: updated,
    };
  }

  async addDelay(user: AuthUser, dto: AddDelayDto) {
    const doctor = await this.resolveDoctorForStaff(user, dto.doctorId);
    const { dateObj, isoDate } = this.normalizeDate(dto.appointmentDate);

    const newDelay = Math.max(0, doctor.delayMinutes + dto.deltaMinutes);
    const updatedDoctor = await this.prisma.doctor.update({
      where: { id: doctor.id },
      data: { delayMinutes: newDelay },
    });

    await this.emitRoomSnapshot(doctor.id, dateObj, isoDate);

    return { doctorId: doctor.id, delayMinutes: updatedDoctor.delayMinutes };
  }

  async updateStatus(user: AuthUser, appointmentId: string, status: AppointmentStatus) {
    if (!user.clinicId) {
      throw new ForbiddenException('Staff user must belong to a clinic');
    }

    const appt = await this.prisma.appointment.findUnique({ where: { id: appointmentId } });
    if (!appt) throw new NotFoundException('Appointment not found');
    if (appt.clinicId !== user.clinicId) {
      throw new ForbiddenException('Tenant isolation violation: appointment belongs to another clinic');
    }

    const updated = await this.prisma.appointment.update({
      where: { id: appointmentId },
      data: {
        status,
        ...(status === AppointmentStatus.CHECKED_IN ? { checkedInAt: new Date() } : {}),
        ...(status === AppointmentStatus.COMPLETED ? { completedAt: new Date() } : {}),
      },
    });

    const isoDate = appt.appointmentDate.toISOString().slice(0, 10);
    await this.emitRoomSnapshot(appt.doctorId, appt.appointmentDate, isoDate);

    return updated;
  }

  async updatePaymentStatus(
    user: AuthUser,
    appointmentId: string,
    dto: UpdatePaymentStatusDto,
  ) {
    if (!user.clinicId) {
      throw new ForbiddenException('Staff user must belong to a clinic');
    }

    const appt = await this.prisma.appointment.findUnique({ where: { id: appointmentId } });
    if (!appt) throw new NotFoundException('Appointment not found');
    if (appt.clinicId !== user.clinicId) {
      throw new ForbiddenException('Tenant isolation violation: appointment belongs to another clinic');
    }

    const updated = await this.prisma.appointment.update({
      where: { id: appointmentId },
      data: {
        feePaid: dto.feePaid,
        paidAmount: dto.feePaid ? (dto.paidAmount ?? null) : null,
        // Automatically mark patient checked in if they paid at reception while still BOOKED
        ...(dto.feePaid && appt.status === AppointmentStatus.BOOKED
          ? { status: AppointmentStatus.CHECKED_IN, checkedInAt: new Date() }
          : {}),
      },
    });

    const isoDate = appt.appointmentDate.toISOString().slice(0, 10);
    await this.emitRoomSnapshot(appt.doctorId, appt.appointmentDate, isoDate);

    return updated;
  }

  async reorderQueue(user: AuthUser, dto: ReorderQueueDto) {
    const doctor = await this.resolveDoctorForStaff(user, dto.doctorId);
    const { dateObj, isoDate } = this.normalizeDate(dto.appointmentDate);

    const uniqueIds = Array.from(new Set(dto.orderedIds));
    const validAppointments = await this.prisma.appointment.findMany({
      where: {
        id: { in: uniqueIds },
        clinicId: doctor.clinicId,
        doctorId: doctor.id,
        appointmentDate: dateObj,
      },
      select: { id: true },
    });

    const validSet = new Set(validAppointments.map((a) => a.id));
    const orderedValidIds = uniqueIds.filter((id) => validSet.has(id));

    await this.prisma.$transaction(
      orderedValidIds.map((id, index) =>
        this.prisma.appointment.update({
          where: { id },
          data: { queueOrder: index + 1 },
        }),
      ),
    );

    await this.emitRoomSnapshot(doctor.id, dateObj, isoDate);

    return { ok: true, count: orderedValidIds.length };
  }

  async getPublicTracker(appointmentId: string) {
    const appt = await this.prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: {
        clinic: {
          select: { id: true, name: true, slug: true, locality: true, address: true, phone: true },
        },
        doctor: {
          include: { user: { select: { name: true } } },
        },
        invoice: true,
        prescription: true,
      },
    });

    if (!appt) {
      throw new NotFoundException('Token not found');
    }

    const [active, waitingAheadCount] = await Promise.all([
      this.prisma.appointment.findFirst({
        where: {
          doctorId: appt.doctorId,
          appointmentDate: appt.appointmentDate,
          status: AppointmentStatus.IN_CONSULTATION,
        },
        select: { tokenNumber: true },
      }),
      this.prisma.appointment.count({
        where: {
          doctorId: appt.doctorId,
          appointmentDate: appt.appointmentDate,
          status: { in: [AppointmentStatus.BOOKED, AppointmentStatus.CHECKED_IN] },
          OR: [
            { queueOrder: { lt: appt.queueOrder } },
            { queueOrder: appt.queueOrder, tokenNumber: { lt: appt.tokenNumber } },
          ],
        },
      }),
    ]);

    const currentToken = active?.tokenNumber ?? 0;
    const isoDate = appt.appointmentDate.toISOString().slice(0, 10);

    return {
      id: appt.id,
      tokenNumber: appt.tokenNumber,
      status: appt.status,
      patientName: appt.patientName,
      appointmentDate: isoDate,
      doctorId: appt.doctorId,
      doctorName: appt.doctor.user.name,
      specialty: appt.doctor.specialty,
      avgConsultMins: appt.doctor.avgConsultMins,
      delayMinutes: appt.doctor.delayMinutes,
      clinicName: appt.clinic.name,
      clinicSlug: appt.clinic.slug,
      clinicLocality: appt.clinic.locality,
      clinicAddress: appt.clinic.address,
      currentToken,
      tokensAhead: appt.status === AppointmentStatus.COMPLETED || appt.status === AppointmentStatus.IN_CONSULTATION ? 0 : waitingAheadCount,
      invoice: appt.invoice,
      prescription: appt.prescription,
    };
  }
}
