import { Injectable, Logger } from '@nestjs/common';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);
  private readonly s3Client: S3Client | null = null;
  private readonly bucket = process.env.S3_BUCKET || '';
  private readonly uploadRoot = path.resolve(process.cwd(), 'uploads');

  constructor() {
    const endpoint = process.env.S3_ENDPOINT;
    const accessKeyId = process.env.S3_ACCESS_KEY_ID;
    const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY;

    if (endpoint && accessKeyId && secretAccessKey && this.bucket) {
      this.s3Client = new S3Client({
        region: process.env.S3_REGION || 'auto',
        endpoint,
        credentials: { accessKeyId, secretAccessKey },
        forcePathStyle: true,
      });
      this.logger.log('StorageService initialized with S3/R2 object storage');
    } else {
      fs.mkdirSync(this.uploadRoot, { recursive: true });
      this.logger.log(`StorageService initialized with local fallback at ${this.uploadRoot}`);
    }
  }

  async uploadBuffer(key: string, buffer: Buffer, contentType: string): Promise<string> {
    const normalizedKey = key.replace(/^\/+/, '');

    if (this.s3Client) {
      await this.s3Client.send(
        new PutObjectCommand({
          Bucket: this.bucket,
          Key: normalizedKey,
          Body: buffer,
          ContentType: contentType,
        }),
      );
      const baseUrl = (process.env.S3_PUBLIC_BASE_URL || '').replace(/\/+$/, '');
      return baseUrl ? `${baseUrl}/${normalizedKey}` : `${process.env.S3_ENDPOINT}/${this.bucket}/${normalizedKey}`;
    }

    const fullPath = path.join(this.uploadRoot, normalizedKey);
    fs.mkdirSync(path.dirname(fullPath), { recursive: true });
    fs.writeFileSync(fullPath, buffer);

    const publicApi = (process.env.PUBLIC_API_URL || 'http://localhost:4000').replace(/\/+$/, '');
    return `${publicApi}/uploads/${normalizedKey}`;
  }
}
