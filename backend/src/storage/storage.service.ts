import { Injectable, Logger } from '@nestjs/common';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import * as fs from 'fs';
import * as path from 'path';

interface CloudflareImagesUploadResponse {
  success: boolean;
  errors?: Array<{ code: number; message: string }>;
  result?: {
    id: string;
    variants?: string[];
  };
}

@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);
  private readonly r2Client: S3Client | null = null;
  private readonly r2Bucket = (process.env.R2_BUCKET || '').trim();
  private readonly r2Endpoint: string;
  private readonly r2PublicBaseUrl = (process.env.R2_PUBLIC_BASE_URL || '').trim().replace(/\/+$/, '');

  private readonly cfAccountId = (
    process.env.CLOUDFLARE_ACCOUNT_ID ||
    process.env.R2_ACCOUNT_ID ||
    ''
  ).trim();
  private readonly cfImagesToken = (process.env.CLOUDFLARE_IMAGES_API_TOKEN || '').trim();
  private readonly cfImagesDeliveryUrl = (process.env.CLOUDFLARE_IMAGES_DELIVERY_URL || '')
    .trim()
    .replace(/\/+$/, '');
  private readonly cfImagesVariant = (process.env.CLOUDFLARE_IMAGES_VARIANT || 'public').trim();

  private readonly uploadRoot = path.resolve(process.cwd(), 'uploads');

  constructor() {
    const accountId = (process.env.R2_ACCOUNT_ID || '').trim();
    this.r2Endpoint = (
      process.env.R2_ENDPOINT ||
      (accountId ? `https://${accountId}.r2.cloudflarestorage.com` : '')
    )
      .trim()
      .replace(/\/+$/, '');

    const accessKeyId = (process.env.R2_ACCESS_KEY_ID || '').trim();
    const secretAccessKey = (process.env.R2_SECRET_ACCESS_KEY || '').trim();

    if (this.r2Endpoint && accessKeyId && secretAccessKey && this.r2Bucket) {
      this.r2Client = new S3Client({
        region: 'auto',
        endpoint: this.r2Endpoint,
        credentials: { accessKeyId, secretAccessKey },
        forcePathStyle: true,
      });
      this.logger.log('StorageService initialized with Cloudflare R2 object storage');
    } else {
      fs.mkdirSync(this.uploadRoot, { recursive: true });
      this.logger.log(`StorageService initialized with local fallback at ${this.uploadRoot}`);
    }

    if (this.cfAccountId && this.cfImagesToken) {
      this.logger.log('StorageService enabled Cloudflare Images for image uploads');
    }
  }

  /**
   * Upload a binary object (PDF receipts, general files, or fallback images)
   * to Cloudflare R2, falling back to local ./uploads when R2 is not configured.
   */
  async uploadBuffer(key: string, buffer: Buffer, contentType: string): Promise<string> {
    const normalizedKey = key.replace(/^\/+/, '');

    if (this.r2Client) {
      await this.r2Client.send(
        new PutObjectCommand({
          Bucket: this.r2Bucket,
          Key: normalizedKey,
          Body: buffer,
          ContentType: contentType,
        }),
      );
      if (this.r2PublicBaseUrl) {
        return `${this.r2PublicBaseUrl}/${normalizedKey}`;
      }
      return `${this.r2Endpoint}/${this.r2Bucket}/${normalizedKey}`;
    }

    const fullPath = path.join(this.uploadRoot, normalizedKey);
    fs.mkdirSync(path.dirname(fullPath), { recursive: true });
    fs.writeFileSync(fullPath, buffer);

    const publicApi = (process.env.PUBLIC_API_URL || 'http://localhost:4000').replace(/\/+$/, '');
    return `${publicApi}/uploads/${normalizedKey}`;
  }

  /**
   * Upload an image (e.g., prescription photo) to Cloudflare Images when configured.
   * Falls back to uploadBuffer() (Cloudflare R2 -> local ./uploads).
   */
  async uploadImage(
    key: string,
    buffer: Buffer,
    contentType: string,
    filename?: string,
  ): Promise<string> {
    if (this.cfAccountId && this.cfImagesToken) {
      const normalizedKey = key.replace(/^\/+/, '');
      const uploadName = filename || path.basename(normalizedKey);
      const form = new FormData();
      const blob = new Blob([new Uint8Array(buffer)], { type: contentType });
      form.append('file', blob, uploadName);
      form.append('id', normalizedKey);

      const response = await fetch(
        `https://api.cloudflare.com/client/v4/accounts/${this.cfAccountId}/images/v1`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${this.cfImagesToken}`,
          },
          body: form,
        },
      );

      const data = (await response.json()) as CloudflareImagesUploadResponse;
      if (!response.ok || !data.success || !data.result) {
        const errMsg =
          data.errors?.map((e) => e.message).join('; ') || `HTTP ${response.status}`;
        throw new Error(`Cloudflare Images upload failed: ${errMsg}`);
      }

      if (this.cfImagesDeliveryUrl) {
        return `${this.cfImagesDeliveryUrl}/${data.result.id}/${this.cfImagesVariant}`;
      }
      if (data.result.variants && data.result.variants.length > 0) {
        return data.result.variants[0];
      }
      throw new Error('Cloudflare Images upload succeeded but returned no delivery URL');
    }

    return this.uploadBuffer(key, buffer, contentType);
  }
}
