import { Injectable, Logger } from '@nestjs/common';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);
  private readonly r2Client: S3Client | null = null;
  private readonly r2Bucket = (process.env.R2_BUCKET || '').trim();
  private readonly r2Endpoint: string;
  private readonly r2PublicBaseUrl = (process.env.R2_PUBLIC_BASE_URL || '').trim().replace(/\/+$/, '');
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
  }

  /**
   * Upload a binary object (prescription photos, PDF receipts, general files)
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
}
