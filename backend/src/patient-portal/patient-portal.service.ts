import { Injectable } from '@nestjs/common';
import { AuthUser } from '../common/decorators/current-user.decorator';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PatientPortalService {
  constructor(private prisma: PrismaService) {}

  async getMyVisits(user: AuthUser) {
    const cleanPhone = user.phone.replace(/\D/g, '').slice(-10);

    return this.prisma.appointment.findMany({
      where: { patientPhone: cleanPhone },
      orderBy: [{ appointmentDate: 'desc' }, { createdAt: 'desc' }],
      include: {
        clinic: {
          select: {
            id: true,
            name: true,
            slug: true,
            locality: true,
            city: true,
            address: true,
            phone: true,
          },
        },
        doctor: {
          include: {
            user: { select: { name: true } },
          },
        },
        prescription: true,
        invoice: true,
      },
    });
  }
}
