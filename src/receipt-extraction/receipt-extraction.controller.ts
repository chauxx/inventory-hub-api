import {
  BadRequestException,
  Body,
  Controller,
  HttpCode,
  ParseFilePipeBuilder,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Express } from 'express';
import { receiptEnrichmentRequestSchema } from './receipt-enrichment.schema.js';
import { ReceiptEnrichmentService } from './receipt-enrichment.service.js';
import { ReceiptExtractionService } from './receipt-extraction.service.js';

@Controller('receipt-extraction')
export class ReceiptExtractionController {
  constructor(
    private readonly receiptExtraction: ReceiptExtractionService,
    private readonly receiptEnrichment: ReceiptEnrichmentService,
  ) {}

  @Post('enrich')
  @HttpCode(200)
  enrich(@Body() body: unknown) {
    const request = receiptEnrichmentRequestSchema.safeParse(body);
    if (!request.success) {
      throw new BadRequestException('Invalid receipt data');
    }
    return this.receiptEnrichment.enrich(request.data);
  }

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
