import Anthropic from '@anthropic-ai/sdk';
import { BadGatewayException, Logger } from '@nestjs/common';
import { ReceiptExtractionService } from './receipt-extraction.service.js';

describe('ReceiptExtractionService', () => {
  const receipt = {
    purchaseDate: '2026-01-02',
    store: 'Example store',
    orderNumber: null,
    products: [
      {
        name: 'Example product',
        model: null,
        brand: null,
        quantity: 2,
        unitPrice: 49.5,
      },
    ],
  };
  const pdf = Buffer.from('%PDF-1.4\n%%EOF');
  let responseBody: object;
  let fetchMock: ReturnType<typeof vi.fn<typeof fetch>>;
  let service: ReceiptExtractionService;

  beforeEach(() => {
    responseBody = {
      id: 'msg_test',
      type: 'message',
      role: 'assistant',
      model: 'claude-haiku-5-5',
      stop_reason: 'end_turn',
      stop_sequence: null,
      usage: { input_tokens: 1, output_tokens: 1 },
      content: [{ type: 'text', text: JSON.stringify(receipt) }],
    };
    fetchMock = vi.fn<typeof fetch>(async () => {
      return new Response(JSON.stringify(responseBody), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    });
    const anthropic = new Anthropic({
      apiKey: 'test-key',
      fetch: fetchMock,
      maxRetries: 0,
    });
    service = new ReceiptExtractionService(anthropic);
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('sends the PDF and returns validated extracted data', async () => {
    await expect(service.extract(pdf)).resolves.toEqual(receipt);

    const request = fetchMock.mock.calls[0]?.[1];
    if (typeof request?.body !== 'string') {
      throw new Error('Expected a JSON request body');
    }
    const body = JSON.parse(request.body) as {
      messages: Array<{
        content: Array<{
          type: string;
          source?: { data: string; media_type: string };
        }>;
      }>;
      output_config: { format: { type: string } };
    };
    expect(body.messages[0]?.content[0]).toMatchObject({
      type: 'document',
      source: { media_type: 'application/pdf', data: pdf.toString('base64') },
    });
    expect(body.output_config.format.type).toBe('json_schema');
  });

  it('rejects invalid structured data from Claude', async () => {
    responseBody = {
      ...responseBody,
      content: [{ type: 'text', text: '{"purchaseDate": 42}' }],
    };
    await expect(service.extract(pdf)).rejects.toBeInstanceOf(
      BadGatewayException,
    );
  });

  it('rejects incomplete Claude responses even when their content is valid', async () => {
    responseBody = { ...responseBody, stop_reason: 'max_tokens' };
    await expect(service.extract(pdf)).rejects.toBeInstanceOf(
      BadGatewayException,
    );
  });

  it('rejects a response without extracted data', async () => {
    responseBody = { ...responseBody, stop_reason: 'refusal', content: [] };
    await expect(service.extract(pdf)).rejects.toBeInstanceOf(
      BadGatewayException,
    );
  });

  it('surfaces provider errors without returning their details', async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          type: 'error',
          error: { type: 'rate_limit_error', message: 'provider detail' },
        }),
        {
          status: 429,
          headers: { 'content-type': 'application/json' },
        },
      ),
    );
    await expect(service.extract(pdf)).rejects.toThrow(
      'Receipt analysis failed',
    );
  });
});
