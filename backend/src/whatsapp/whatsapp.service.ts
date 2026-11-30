import { Injectable, Logger } from '@nestjs/common';
import axios from 'axios';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class WhatsAppService {
  private readonly logger = new Logger(WhatsAppService.name);

  constructor(private prisma: PrismaService) {}

  private normalizePhone(phone: string): string {
    const digits = phone.replace(/\D/g, '');
    if (digits.length === 10) return `91${digits}`;
    return digits;
  }

  /**
   * Fires WhatsApp send completely out-of-band so booking/queue endpoints
   * never block on Meta API latency or outages.
   */
  dispatchTemplateAsync(
    clinicId: string,
    toPhone: string,
    templateName: string,
    bodyParams: string[],
  ): void {
    setImmediate(() => {
      this.sendTemplate(clinicId, toPhone, templateName, bodyParams).catch((err) => {
        this.logger.error(`Unexpected async WhatsApp error: ${err?.message || err}`);
      });
    });
  }

  async sendTemplate(
    clinicId: string,
    toPhone: string,
    templateName: string,
    bodyParams: string[],
    retryLogId?: string,
  ): Promise<{ status: string; messageId?: string; logId: string }> {
    const normalizedPhone = this.normalizePhone(toPhone);
    const token = process.env.WHATSAPP_TOKEN;
    const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
    const payload = {
      to: normalizedPhone,
      templateName,
      bodyParams,
    };

    // Graceful dev/demo mode when Meta credentials are not configured
    if (!token || !phoneNumberId) {
      const mockId = `mock_${Date.now()}`;
      this.logger.log(
        `[WhatsApp MOCK_SENT] clinic=${clinicId} to=${normalizedPhone} template=${templateName} params=${JSON.stringify(bodyParams)}`,
      );
      const log = retryLogId
        ? await this.prisma.whatsAppLog.update({
            where: { id: retryLogId },
            data: {
              status: 'MOCK_SENT',
              messageId: mockId,
              errorMessage: null,
              retryCount: { increment: 1 },
            },
          })
        : await this.prisma.whatsAppLog.create({
            data: {
              clinicId,
              recipient: normalizedPhone,
              templateName,
              payload,
              status: 'MOCK_SENT',
              messageId: mockId,
            },
          });

      await this.prisma.clinic.update({
        where: { id: clinicId },
        data: { whatsappUsed: { increment: 1 } },
      });

      return { status: 'MOCK_SENT', messageId: mockId, logId: log.id };
    }

    try {
      const apiUrl = `https://graph.facebook.com/v21.0/${phoneNumberId}/messages`;
      const response = await axios.post(
        apiUrl,
        {
          messaging_product: 'whatsapp',
          to: normalizedPhone,
          type: 'template',
          template: {
            name: templateName,
            language: { code: 'en' },
            components: [
              {
                type: 'body',
                parameters: bodyParams.map((text) => ({ type: 'text', text })),
              },
            ],
          },
        },
        {
          timeout: 8000,
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        },
      );

      const messageId = response.data?.messages?.[0]?.id as string | undefined;
      const log = retryLogId
        ? await this.prisma.whatsAppLog.update({
            where: { id: retryLogId },
            data: {
              status: 'SENT',
              messageId,
              errorMessage: null,
              retryCount: { increment: 1 },
            },
          })
        : await this.prisma.whatsAppLog.create({
            data: {
              clinicId,
              recipient: normalizedPhone,
              templateName,
              payload,
              status: 'SENT',
              messageId,
            },
          });

      await this.prisma.clinic.update({
        where: { id: clinicId },
        data: { whatsappUsed: { increment: 1 } },
      });

      return { status: 'SENT', messageId, logId: log.id };
    } catch (error: any) {
      const errMsg = JSON.stringify(error?.response?.data || error?.message || 'Unknown error');
      this.logger.error(`WhatsApp send failed for ${normalizedPhone}: ${errMsg}`);

      const log = retryLogId
        ? await this.prisma.whatsAppLog.update({
            where: { id: retryLogId },
            data: {
              status: 'FAILED',
              errorMessage: errMsg,
              retryCount: { increment: 1 },
            },
          })
        : await this.prisma.whatsAppLog.create({
            data: {
              clinicId,
              recipient: normalizedPhone,
              templateName,
              payload,
              status: 'FAILED',
              errorMessage: errMsg,
            },
          });

      return { status: 'FAILED', logId: log.id };
    }
  }
}
