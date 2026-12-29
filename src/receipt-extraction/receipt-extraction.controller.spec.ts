import { Test, TestingModule } from '@nestjs/testing';
import { ReceiptEnrichmentService } from './receipt-enrichment.service.js';
import { ReceiptExtractionController } from './receipt-extraction.controller.js';
import { ReceiptExtractionService } from './receipt-extraction.service.js';

describe('ReceiptExtractionController', () => {
  let controller: ReceiptExtractionController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ReceiptExtractionController],
      providers: [
        { provide: ReceiptExtractionService, useValue: { extract: vi.fn() } },
        { provide: ReceiptEnrichmentService, useValue: { enrich: vi.fn() } },
      ],
    }).compile();

    controller = module.get<ReceiptExtractionController>(
      ReceiptExtractionController,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
