import {
  CreateBucketCommand,
  HeadBucketCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class S3ConfigProvider implements OnModuleInit {
  private readonly logger = new Logger(S3ConfigProvider.name);
  private readonly s3: S3Client;
  private readonly bucketName: string;
  private readonly isLocalStack: boolean;

  constructor(private readonly config: ConfigService) {
    this.bucketName = this.config.getOrThrow<string>('S3_BUCKET');
    const endpoint = this.config.get<string>('S3_ENDPOINT');
    this.isLocalStack = !!endpoint;

    this.s3 = new S3Client({
      region: this.config.getOrThrow<string>('AWS_REGION'),
      ...(endpoint && {
        endpoint,
        forcePathStyle: this.config.get('S3_FORCE_PATH_STYLE') !== 'false',
        credentials: {
          accessKeyId: this.config.get<string>('AWS_ACCESS_KEY_ID', 'test'),
          secretAccessKey: this.config.get<string>(
            'AWS_SECRET_ACCESS_KEY',
            'test',
          ),
        },
      }),
    });
  }

  getS3(): S3Client {
    return this.s3;
  }

  getBucketName(): string {
    return this.bucketName;
  }

  async onModuleInit(): Promise<void> {
    if (!this.isLocalStack) return; // never auto-create buckets in real AWS
    await this.ensureBucket();
  }

  private async ensureBucket(): Promise<void> {
    try {
      await this.s3.send(new HeadBucketCommand({ Bucket: this.bucketName }));
      this.logger.log(`Bucket exists: ${this.bucketName}`);
    } catch (error: unknown) {
      const status = (error as { $metadata?: { httpStatusCode?: number } })
        ?.$metadata?.httpStatusCode;
      if (status !== 404) throw error;

      await this.s3.send(new CreateBucketCommand({ Bucket: this.bucketName }));
      this.logger.log(`Bucket created: ${this.bucketName}`);
    }
  }
}
