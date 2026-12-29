import Anthropic from '@anthropic-ai/sdk';
import { Module } from '@nestjs/common';
import { ReceiptEnrichmentService } from './receipt-enrichment.service.js';
import { ReceiptExtractionController } from './receipt-extraction.controller.js';
import { ReceiptExtractionService } from './receipt-extraction.service.js';

@Module({
  controllers: [ReceiptExtractionController],
  providers: [
    ReceiptExtractionService,
    ReceiptEnrichmentService,
    { provide: Anthropic, useFactory: () => new Anthropic({ maxRetries: 0 }) },
  ],
})
export class ReceiptExtractionModule {}
