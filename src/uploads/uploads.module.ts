import { Module } from '@nestjs/common';
import { UploadsController } from './uploads.controller.js';
import { UploadsService } from './uploads.service.js';
import { S3ConfigProvider } from '../config/s3.config.js';

@Module({
  controllers: [UploadsController],
  providers: [S3ConfigProvider, UploadsService],
  exports: [UploadsService],
})
export class UploadsModule {}
