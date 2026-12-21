import { BadRequestException } from '@nestjs/common';
import { PrescriptionsService } from './prescriptions.service';

describe('PrescriptionsService', () => {
  const makeService = () => {
    const prisma: any = {
      appointment: { findUnique: jest.fn() },
      prescription: { upsert: jest.fn() },
    };
    const storage: any = { uploadImage: jest.fn(), uploadBuffer: jest.fn() };
    const whatsapp: any = { dispatchTemplateAsync: jest.fn() };
    return {
      prisma,
      storage,
      whatsapp,
      service: new PrescriptionsService(prisma, storage, whatsapp),
    };
  };

  const staffUser: any = {
    userId: 'u1',
    phone: '9876543211',
    name: 'Staff',
    role: 'RECEPTIONIST',
    clinicId: 'clinic-1',
    doctorId: null,
  };

  it('rejects upload when appointmentId is missing', async () => {
    const { service } = makeService();
    await expect(
      service.uploadRxPhoto(staffUser, '', { originalname: 'rx.jpg', mimetype: 'image/jpeg', buffer: Buffer.from('a') } as any),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects non-image MIME types', async () => {
    const { service } = makeService();
    await expect(
      service.uploadRxPhoto(
        staffUser,
        'appt-1',
        { originalname: 'payload.html', mimetype: 'text/html', buffer: Buffer.from('<html></html>') } as any,
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('uploads valid image and dispatches WhatsApp summary', async () => {
    const { prisma, storage, whatsapp, service } = makeService();
    prisma.appointment.findUnique.mockResolvedValue({
      id: 'appt-1',
      clinicId: 'clinic-1',
      patientName: 'Ankit',
      patientPhone: '9876543210',
      clinic: { name: 'City Care Clinic' },
      invoice: null,
    });
    storage.uploadImage.mockResolvedValue('https://imagedelivery.net/hash/rx-1/public');
    prisma.prescription.upsert.mockResolvedValue({
      id: 'rx-1',
      appointmentId: 'appt-1',
      imageUrl: 'https://imagedelivery.net/hash/rx-1/public',
    });

    const res = await service.uploadRxPhoto(
      staffUser,
      'appt-1',
      { originalname: 'rx.png', mimetype: 'image/png', buffer: Buffer.from('img') } as any,
      'Take after meals',
    );

    expect(res.id).toBe('rx-1');
    expect(storage.uploadImage).toHaveBeenCalled();
    expect(whatsapp.dispatchTemplateAsync).toHaveBeenCalled();
  });
});
