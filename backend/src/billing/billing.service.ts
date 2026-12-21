import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import PDFDocument from 'pdfkit';
import { AppointmentStatus } from '../generated/prisma/client';
import { mergeClinicBranding } from '../common/clinic-config';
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

  private async fetchImageBuffer(url?: string | null): Promise<Buffer | null> {
    if (!url || !/^https?:\/\//i.test(url)) return null;
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timer);
      if (!res.ok) return null;
      const arr = await res.arrayBuffer();
      return Buffer.from(arr);
    } catch {
      return null;
    }
  }

  private async renderReceiptPdf(params: {
    invoiceNumber: string;
    clinicName: string;
    clinicAddress: string;
    clinicPhone?: string | null;
    logoBuffer?: Buffer | null;
    backgroundBuffer?: Buffer | null;
    primaryColor?: string;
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
      const doc = new PDFDocument({ size: 'A5', margin: 28 });
      const chunks: Buffer[] = [];
      const pageWidth = doc.page.width; // ~419.5
      const pageHeight = doc.page.height; // ~595.3
      const margin = 28;
      const contentWidth = pageWidth - margin * 2;
      const primary = params.primaryColor || '#059669';

      doc.on('data', (chunk: Buffer) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      // Optional full-page custom bill background / letterhead
      if (params.backgroundBuffer) {
        try {
          doc.image(params.backgroundBuffer, 0, 0, { width: pageWidth, height: pageHeight });
          // Translucent white overlay panel so fields remain crisp & legible
          doc
            .save()
            .fillOpacity(0.86)
            .roundedRect(margin - 6, margin - 6, contentWidth + 12, pageHeight - (margin - 6) * 2, 10)
            .fill('#FFFFFF')
            .restore();
        } catch {
          // Ignore invalid/unsupported background image format
        }
      }

      // Header: optional logo + clinic name & address
      let headerY = margin + 4;
      if (params.logoBuffer) {
        try {
          doc.image(params.logoBuffer, pageWidth / 2 - 22, headerY, {
            fit: [44, 44],
            align: 'center',
          });
          headerY += 50;
        } catch {
          // Ignore invalid logo format
        }
      }

      doc
        .fillColor('#0F172A')
        .fontSize(15)
        .font('Helvetica-Bold')
        .text(params.clinicName, margin, headerY, { width: contentWidth, align: 'center' });
      doc
        .fillColor('#475569')
        .fontSize(8.5)
        .font('Helvetica')
        .text(params.clinicAddress, { width: contentWidth, align: 'center' });
      if (params.clinicPhone) {
        doc.text(`Phone: +91 ${params.clinicPhone}`, { width: contentWidth, align: 'center' });
      }

      doc.moveDown(0.5);
      const badgeY = doc.y;
      doc.roundedRect(pageWidth / 2 - 58, badgeY, 116, 18, 9).fill(primary);
      doc
        .fillColor('#FFFFFF')
        .fontSize(8.5)
        .font('Helvetica-Bold')
        .text('PAYMENT RECEIPT', pageWidth / 2 - 58, badgeY + 4.5, {
          width: 116,
          align: 'center',
        });

      doc.y = badgeY + 28;
      doc.moveTo(margin, doc.y).lineTo(pageWidth - margin, doc.y).strokeColor('#CBD5E1').stroke();
      doc.moveDown(0.6);

      // Metadata grid
      const metaTop = doc.y;
      const half = contentWidth / 2 - 6;

      doc.fillColor('#64748B').fontSize(7.5).font('Helvetica-Bold');
      doc.text('PATIENT DETAILS', margin, metaTop);
      doc.text('RECEIPT DETAILS', margin + half + 12, metaTop);

      const rowY = metaTop + 12;
      doc.fillColor('#0F172A').fontSize(9.5).font('Helvetica-Bold');
      doc.text(params.patientName, margin, rowY, { width: half });
      doc.fontSize(8.5).font('Helvetica').fillColor('#334155');
      doc.text(`Phone: +91 ${params.patientPhone}`, margin, rowY + 13, { width: half });
      doc.text(`Doctor: ${params.doctorName}`, margin, rowY + 25, { width: half });
      doc.fillColor('#64748B').fontSize(7.5).text(params.doctorQual, margin, rowY + 36, { width: half });

      doc.fillColor('#334155').fontSize(8.5).font('Helvetica');
      doc.text(`No: ${params.invoiceNumber}`, margin + half + 12, rowY, { width: half, align: 'right' });
      doc.text(`Date: ${params.dateStr}`, margin + half + 12, rowY + 13, { width: half, align: 'right' });
      doc.text(`Token: #${params.tokenNumber}`, margin + half + 12, rowY + 25, { width: half, align: 'right' });
      doc.font('Helvetica-Bold').fillColor(primary).text(`Paid via ${params.paymentMode}`, margin + half + 12, rowY + 36, { width: half, align: 'right' });

      // Line Items Table
      let tableY = rowY + 58;
      doc.rect(margin, tableY, contentWidth, 22).fill('#F1F5F9');
      doc.fillColor('#334155').fontSize(8.5).font('Helvetica-Bold');
      doc.text('#', margin + 8, tableY + 7, { width: 20 });
      doc.text('DESCRIPTION', margin + 28, tableY + 7, { width: contentWidth - 116 });
      doc.text('AMOUNT (INR)', margin + contentWidth - 88, tableY + 7, { width: 80, align: 'right' });

      tableY += 22;
      doc.font('Helvetica').fontSize(9).fillColor('#0F172A');
      params.items.forEach((item, index) => {
        const rowHeight = 22;
        doc.text(String(index + 1), margin + 8, tableY + 6, { width: 20 });
        doc.text(item.name, margin + 28, tableY + 6, { width: contentWidth - 116 });
        doc.font('Helvetica-Bold').text(`Rs. ${item.amount}`, margin + contentWidth - 88, tableY + 6, {
          width: 80,
          align: 'right',
        });
        doc.font('Helvetica');
        tableY += rowHeight;
        doc
          .moveTo(margin, tableY)
          .lineTo(pageWidth - margin, tableY)
          .strokeColor('#E2E8F0')
          .stroke();
      });

      // Total Paid Bar
      tableY += 10;
      doc.roundedRect(margin, tableY, contentWidth, 28, 6).fill('#0F172A');
      doc.fillColor('#FFFFFF').fontSize(10).font('Helvetica-Bold');
      doc.text('TOTAL PAID', margin + 12, tableY + 8, { width: 150 });
      doc.fontSize(11.5).text(`Rs. ${params.totalAmount}`, margin + contentWidth - 120, tableY + 7, {
        width: 108,
        align: 'right',
      });

      // Footer
      doc
        .fontSize(7.5)
        .font('Helvetica')
        .fillColor('#64748B')
        .text(
          'This is a computer-generated receipt. Thank you for visiting!',
          margin,
          pageHeight - margin - 22,
          { width: contentWidth, align: 'center' },
        );
      doc
        .fontSize(7)
        .text('Powered by Illajwala • Paperless Clinic Billing', margin, pageHeight - margin - 10, {
          width: contentWidth,
          align: 'center',
        });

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

    const branding = mergeClinicBranding(appt.clinic.branding, {});
    const [logoBuffer, backgroundBuffer] = await Promise.all([
      this.fetchImageBuffer(branding.logoUrl),
      this.fetchImageBuffer(branding.billBackgroundUrl),
    ]);

    const amount = dto.items.reduce((sum, item) => sum + Number(item.amount || 0), 0);
    const isoDate = appt.appointmentDate.toISOString().slice(0, 10);
    const invoiceNumber = `INV-${isoDate.replace(/-/g, '')}-${String(appt.tokenNumber).padStart(3, '0')}-${appt.id.slice(-4).toUpperCase()}`;

    const pdfBuffer = await this.renderReceiptPdf({
      invoiceNumber,
      clinicName: appt.clinic.name,
      clinicAddress: `${appt.clinic.address}, ${appt.clinic.locality}, ${appt.clinic.city}`,
      clinicPhone: appt.clinic.phone,
      logoBuffer,
      backgroundBuffer,
      primaryColor: branding.primaryColor,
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
