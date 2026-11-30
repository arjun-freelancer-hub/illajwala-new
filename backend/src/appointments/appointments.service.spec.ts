import { ForbiddenException } from '@nestjs/common';
import { AppointmentStatus } from '../generated/prisma/client';
import { AppointmentsService } from './appointments.service';

describe('AppointmentsService', () => {
  const makeMocks = () => {
    const prisma: any = {
      doctor: { findFirst: jest.fn(), findUnique: jest.fn(), update: jest.fn() },
      appointment: {
        findFirst: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn(),
        count: jest.fn(),
      },
      $transaction: jest.fn(),
    };
    const whatsapp: any = { dispatchTemplateAsync: jest.fn() };
    const queueGateway: any = { emitQueueUpdate: jest.fn() };
    return { prisma, whatsapp, queueGateway, service: new AppointmentsService(prisma, whatsapp, queueGateway) };
  };

  it('retries atomic token creation when P2002 unique collision occurs', async () => {
    const { prisma, whatsapp, service } = makeMocks();

    prisma.doctor.findFirst.mockResolvedValue({
      id: 'doc-1',
      clinicId: 'clinic-1',
      clinic: { isActive: true, name: 'City Care' },
    });

    const createdAppt = {
      id: 'appt-2',
      clinicId: 'clinic-1',
      doctorId: 'doc-1',
      patientName: 'Ankit',
      patientPhone: '9876543210',
      tokenNumber: 2,
      appointmentDate: new Date('2026-12-01T00:00:00.000Z'),
      doctor: { user: { name: 'Rajesh Verma' } },
      clinic: { name: 'City Care' },
    };

    prisma.$transaction
      .mockRejectedValueOnce({ code: 'P2002' })
      .mockResolvedValueOnce(createdAppt);
    prisma.appointment.findFirst.mockResolvedValue(null);
    prisma.appointment.count.mockResolvedValue(1);
    prisma.doctor.findUnique.mockResolvedValue({ delayMinutes: 0 });

    const res = await service.bookToken({
      clinicId: 'clinic-1',
      doctorId: 'doc-1',
      patientName: 'Ankit',
      patientPhone: '9876543210',
      appointmentDate: '2026-12-01',
    });

    expect(prisma.$transaction).toHaveBeenCalledTimes(2);
    expect(res.tokenNumber).toBe(2);
    expect(whatsapp.dispatchTemplateAsync).toHaveBeenCalledWith(
      'clinic-1',
      '9876543210',
      'booking_confirmed',
      expect.arrayContaining(['Ankit', 'Rajesh Verma', '2026-12-01', '2']),
    );
  });

  it('blocks cross-tenant status update when appointment belongs to another clinic', async () => {
    const { prisma, service } = makeMocks();
    prisma.appointment.findUnique.mockResolvedValue({
      id: 'appt-99',
      clinicId: 'clinic-B',
    });

    await expect(
      service.updateStatus(
        {
          userId: 'u1',
          phone: '9876543211',
          name: 'Staff A',
          role: 'RECEPTIONIST',
          clinicId: 'clinic-A',
          doctorId: null,
        },
        'appt-99',
        AppointmentStatus.CHECKED_IN,
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  it('triggers 3-away WhatsApp alert and emits WebSocket update on callNext', async () => {
    const { prisma, whatsapp, queueGateway, service } = makeMocks();

    prisma.doctor.findFirst.mockResolvedValue({
      id: 'doc-1',
      clinicId: 'clinic-1',
      user: { name: 'Rajesh Verma' },
      clinic: { id: 'clinic-1', name: 'City Care Clinic' },
    });
    prisma.appointment.updateMany.mockResolvedValue({ count: 1 });
    prisma.appointment.findFirst
      .mockResolvedValueOnce({ id: 'a2', tokenNumber: 2, patientPhone: '9000000002' }) // nextPatient
      .mockResolvedValueOnce({ id: 'a5', tokenNumber: 5, patientPhone: '9000000005' }) // threeAway
      .mockResolvedValueOnce({ tokenNumber: 2 }); // active snapshot
    prisma.appointment.update.mockResolvedValue({ id: 'a2', tokenNumber: 2, patientPhone: '9000000002' });
    prisma.appointment.count.mockResolvedValue(3);
    prisma.doctor.findUnique.mockResolvedValue({ delayMinutes: 0 });

    const res = await service.callNext(
      {
        userId: 'u1',
        phone: '9876543211',
        name: 'Pooja',
        role: 'RECEPTIONIST',
        clinicId: 'clinic-1',
        doctorId: null,
      },
      { appointmentDate: '2026-12-01' },
    );

    expect(res.currentToken).toBe(2);
    expect(whatsapp.dispatchTemplateAsync).toHaveBeenCalledWith(
      'clinic-1',
      '9000000005',
      'queue_alert',
      ['City Care Clinic', '2', '5'],
    );
    expect(queueGateway.emitQueueUpdate).toHaveBeenCalledWith(
      'doc-1_2026-12-01',
      expect.objectContaining({ currentToken: 2, totalWaiting: 3 }),
    );
  });
});
