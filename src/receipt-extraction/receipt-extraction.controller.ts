import {
  Controller,
  HttpCode,
  ParseFilePipeBuilder,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Express } from 'express';
import { ReceiptExtractionService } from './receipt-extraction.service.js';

@Controller('receipt-extraction')
export class ReceiptExtractionController {
  constructor(private readonly receiptExtraction: ReceiptExtractionService) {}

  @Post()
  @HttpCode(200)
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: 10 * 1024 * 1024 } }),
  )
  upload(
    @UploadedFile(
      new ParseFilePipeBuilder()
        .addFileTypeValidator({ fileType: 'application/pdf' })
        .build(),
    )
    file: Express.Multer.File,
  ) {
    return this.receiptExtraction.extract(file.buffer);
  }
}
