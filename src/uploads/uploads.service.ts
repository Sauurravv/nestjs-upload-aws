import { PutObjectCommand } from '@aws-sdk/client-s3';
import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { S3ConfigProvider } from '../config/s3.config.js';

@Injectable()
export class UploadsService {
  constructor(private readonly s3Config: S3ConfigProvider) {}


  async upload(fileName: string, file: Buffer, contentType?: string) {
    const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
    const key = `${randomUUID()}-${safeName}`;

    await this.s3Config.getS3().send(
      new PutObjectCommand({
        Bucket: this.s3Config.getBucketName(),
        Key: key,
        Body: file,
        ContentType: contentType,
      }),
    );

    return { key, url: this.s3Config.getObjectUrl(key) };
  }
}