import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import PDFDocument from 'pdfkit';
import { AppointmentStatus } from '../generated/prisma/client';
import { AuthUser } from '../common/decorators/current-user.decorator';
import { QueueGateway } from '../gateway/queue.gateway';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import { WhatsAppService } from '../whatsapp/whatsapp.service';
import { CreateBillingDto } from './billing.dto';

@Injectable()
export class BillingService {
  constructor(
    private prisma: PrismaService,
    private storage: StorageService,
    private whatsapp: WhatsAppService,
    private queueGateway: QueueGateway,
  ) {}

  private async renderReceiptPdf(params: {
    invoiceNumber: string;
    clinicName: string;
    clinicAddress: string;
    clinicPhone?: string | null;
    doctorName: string;
    doctorQual: string;
    patientName: string;
    patientPhone: string;
    tokenNumber: number;
    dateStr: string;
    paymentMode: string;
    items: { name: string; amount: number }[];
    totalAmount: number;
  }): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ size: 'A5', margin: 32 });
      const chunks: Buffer[] = [];

      doc.on('data', (chunk: Buffer) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      doc.fontSize(16).font('Helvetica-Bold').text(params.clinicName, { align: 'center' });
      doc.fontSize(9).font('Helvetica').text(params.clinicAddress, { align: 'center' });
      if (params.clinicPhone) {
        doc.text(`Phone: ${params.clinicPhone}`, { align: 'center' });
      }
      doc.moveDown(0.5);
      doc.moveTo(32, doc.y).lineTo(388, doc.y).stroke('#CBD5E1');
      doc.moveDown(0.6);

      doc.fontSize(11).font('Helvetica-Bold').text('PAYMENT RECEIPT', { align: 'center' });
      doc.moveDown(0.5);

      doc.fontSize(9).font('Helvetica');
      doc.text(`Receipt No: ${params.invoiceNumber}`);
      doc.text(`Date: ${params.dateStr}    |    Token: #${params.tokenNumber}`);
      doc.text(`Doctor: Dr. ${params.doctorName} (${params.doctorQual})`);
      doc.text(`Patient: ${params.patientName} (${params.patientPhone})`);
      doc.text(`Payment Mode: ${params.paymentMode}`);
      doc.moveDown(0.7);

      doc.moveTo(32, doc.y).lineTo(388, doc.y).stroke('#CBD5E1');
      doc.moveDown(0.4);
      doc.font('Helvetica-Bold').text('Description', 32, doc.y, { continued: true });
      doc.text('Amount (INR)', { align: 'right' });
      doc.moveDown(0.3);

      doc.font('Helvetica');
      for (const item of params.items) {
        doc.text(item.name, 32, doc.y, { continued: true });
        doc.text(`Rs. ${item.amount}`, { align: 'right' });
      }

      doc.moveDown(0.5);
      doc.moveTo(32, doc.y).lineTo(388, doc.y).stroke('#0F172A');
      doc.moveDown(0.4);

      doc.fontSize(11).font('Helvetica-Bold').text('Total Paid', 32, doc.y, { continued: true });
      doc.text(`Rs. ${params.totalAmount}`, { align: 'right' });
      doc.moveDown(1.2);

      doc
        .fontSize(8)
        .font('Helvetica')
        .fillColor('#64748B')
        .text('Powered by Illajwala • Paperless Clinic Receipt', { align: 'center' });

      doc.end();
    });
  }

  async createOrUpdateInvoice(user: AuthUser, dto: CreateBillingDto) {
    if (!user.clinicId) {
      throw new ForbiddenException('Staff user must belong to a clinic');
    }

    const appt = await this.prisma.appointment.findUnique({
      where: { id: dto.appointmentId },
      include: {
        clinic: true,
        doctor: { include: { user: { select: { name: true } } } },
        prescription: true,
      },
    });

    if (!appt) throw new NotFoundException('Appointment not found');
    if (appt.clinicId !== user.clinicId) {
      throw new ForbiddenException('Tenant isolation violation');
    }

    const amount = dto.items.reduce((sum, item) => sum + Number(item.amount || 0), 0);
    const isoDate = appt.appointmentDate.toISOString().slice(0, 10);
    const invoiceNumber = `INV-${isoDate.replace(/-/g, '')}-${String(appt.tokenNumber).padStart(3, '0')}-${appt.id.slice(-4).toUpperCase()}`;

    const pdfBuffer = await this.renderReceiptPdf({
      invoiceNumber,
      clinicName: appt.clinic.name,
      clinicAddress: `${appt.clinic.address}, ${appt.clinic.locality}, ${appt.clinic.city}`,
      clinicPhone: appt.clinic.phone,
      doctorName: appt.doctor.user.name,
      doctorQual: appt.doctor.qualification,
      patientName: appt.patientName,
      patientPhone: appt.patientPhone,
      tokenNumber: appt.tokenNumber,
      dateStr: isoDate,
      paymentMode: dto.paymentMode,
      items: dto.items,
      totalAmount: amount,
    });

    const pdfUrl = await this.storage.uploadBuffer(
      `receipts/${appt.clinicId}/${invoiceNumber}.pdf`,
      pdfBuffer,
      'application/pdf',
    );

    const invoice = await this.prisma.invoice.upsert({
      where: { appointmentId: appt.id },
      create: {
        clinicId: appt.clinicId,
        appointmentId: appt.id,
        invoiceNumber,
        amount,
        paymentMode: dto.paymentMode,
        items: dto.items as any,
        pdfUrl,
      },
      update: {
        amount,
        paymentMode: dto.paymentMode,
        items: dto.items as any,
        pdfUrl,
      },
    });

    // Mark consultation completed on billing
    if (appt.status !== AppointmentStatus.COMPLETED) {
      await this.prisma.appointment.update({
        where: { id: appt.id },
        data: { status: AppointmentStatus.COMPLETED, completedAt: new Date() },
      });

      const [active, waitingCount] = await Promise.all([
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
          },
        }),
      ]);

      this.queueGateway.emitQueueUpdate(`${appt.doctorId}_${isoDate}`, {
        doctorId: appt.doctorId,
        appointmentDate: isoDate,
        currentToken: active?.tokenNumber ?? 0,
        delayMinutes: appt.doctor.delayMinutes,
        totalWaiting: waitingCount,
      });
    }

    const appUrl = (process.env.PUBLIC_APP_URL || 'http://localhost:3000').replace(/\/+$/, '');
    const trackerLink = `${appUrl}/track/${appt.id}`;
    this.whatsapp.dispatchTemplateAsync(
      appt.clinicId,
      appt.patientPhone,
      'visit_summary',
      [
        appt.patientName,
        appt.clinic.name,
        `Rs. ${amount} (${dto.paymentMode})`,
        pdfUrl,
        appt.prescription?.imageUrl || trackerLink,
      ],
    );

    return invoice;
  }

  async getByAppointment(appointmentId: string) {
    const invoice = await this.prisma.invoice.findUnique({ where: { appointmentId } });
    if (!invoice) throw new NotFoundException('Invoice not found');
    return invoice;
  }
}
