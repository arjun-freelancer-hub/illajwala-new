import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ClinicsService {
  constructor(private prisma: PrismaService) {}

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
      locality: clinic.locality,
      city: clinic.city,
      address: clinic.address,
      phone: clinic.phone,
      timings: clinic.timings,
      isVerified: clinic.isVerified,
      doctors: doctorsWithQueue,
    };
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
