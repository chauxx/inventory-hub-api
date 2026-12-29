import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import Anthropic from '@anthropic-ai/sdk';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;
  const extract = vi.fn();
  const receipt = {
    purchaseDate: '2026-01-02',
    store: 'Example store',
    orderNumber: null,
    products: [],
  };

  beforeEach(async () => {
    extract.mockReset().mockResolvedValue({
      stop_reason: 'end_turn',
      parsed_output: receipt,
    });
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(Anthropic)
      .useValue({ messages: { parse: extract } })
      .compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('Hello World!');
  });

  it('sends an uploaded PDF for extraction and returns the draft', async () => {
    const pdf = Buffer.from('%PDF-1.4\n%%EOF');
    await request(app.getHttpServer())
      .post('/receipt-extraction')
      .attach('file', pdf, {
        filename: 'receipt.pdf',
        contentType: 'application/pdf',
      })
      .expect(200)
      .expect(receipt);
    expect(extract).toHaveBeenCalledOnce();
    expect(extract.mock.calls[0]?.[0]).toMatchObject({
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'document',
              source: { type: 'base64', data: pdf.toString('base64') },
            },
            { type: 'text' },
          ],
        },
      ],
    });
  });

  it('rejects a missing file', () => {
    return request(app.getHttpServer()).post('/receipt-extraction').expect(400);
  });

  it('rejects a non-PDF even when its declared type is PDF', async () => {
    await request(app.getHttpServer())
      .post('/receipt-extraction')
      .attach('file', Buffer.from('not a PDF'), {
        filename: 'receipt.pdf',
        contentType: 'application/pdf',
      })
      .expect(400);
    expect(extract).not.toHaveBeenCalled();
  });

  it('accepts a PDF at the size limit', () => {
    const pdf = Buffer.alloc(10 * 1024 * 1024);
    pdf.write('%PDF-1.4\n');
    return request(app.getHttpServer())
      .post('/receipt-extraction')
      .attach('file', pdf, {
        filename: 'receipt.pdf',
        contentType: 'application/pdf',
      })
      .expect(200);
  });

  it('rejects a PDF above the size limit', async () => {
    const pdf = Buffer.alloc(10 * 1024 * 1024 + 1);
    pdf.write('%PDF-1.4\n');
    await request(app.getHttpServer())
      .post('/receipt-extraction')
      .attach('file', pdf, {
        filename: 'receipt.pdf',
        contentType: 'application/pdf',
      })
      .expect(413);
    expect(extract).not.toHaveBeenCalled();
  });

  it('returns an error when analysis fails', async () => {
    extract.mockRejectedValueOnce(new Error('provider failure'));
    await request(app.getHttpServer())
      .post('/receipt-extraction')
      .attach('file', Buffer.from('%PDF-1.4\n%%EOF'), {
        filename: 'receipt.pdf',
        contentType: 'application/pdf',
      })
      .expect(502)
      .expect({
        statusCode: 502,
        message: 'Receipt analysis failed',
        error: 'Bad Gateway',
      });
  });

  afterEach(async () => {
    await app.close();
  });
});
