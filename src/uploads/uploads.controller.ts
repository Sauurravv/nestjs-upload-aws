import {
  Controller,
  FileTypeValidator,
  MaxFileSizeValidator,
  ParseFilePipe,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { minutes, Throttle } from '@nestjs/throttler';
import { UploadsService } from './uploads.service.js';

const MAX_SIZE = 5 * 1024 * 1024; // 5 MB

@Controller('uploads')
export class UploadsController {
  constructor(private readonly uploadsService: UploadsService) {}

  @Post()
  @Throttle({ default: { limit: 3, ttl: minutes(1) } })
  @UseInterceptors(
    FileInterceptor('uploads', { limits: { fileSize: MAX_SIZE } }),
  )
  async uploadFile(
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: MAX_SIZE }),
          new FileTypeValidator({ fileType: /^image\/(png|jpeg|jpg)$/ }),
        ],
      }),
    )
    file: Express.Multer.File,
  ) {
    const { key, url } = await this.uploadsService.upload(
      file.originalname,
      file.buffer,
      file.mimetype,
    );

    return {
      message: 'File uploaded successfully',
      fileName: file.originalname,
      key,
      url,
    };
  }
}
