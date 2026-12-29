import Anthropic from '@anthropic-ai/sdk';
import { BadGatewayException, Logger } from '@nestjs/common';
import { ReceiptEnrichmentService } from './receipt-enrichment.service.js';

describe('ReceiptEnrichmentService', () => {
  const request = {
    store: 'Elkjøp',
    products: [{ name: 'Drill', brand: 'Bosch', model: null }],
    categories: ['Tools'],
  };
  const searchResults = [
    { url: 'https://www.elkjop.no/drills', title: 'Drills' },
    { url: 'https://www.bosch.no/gsb-18v', title: 'Bosch GSB 18V drill' },
    { url: 'https://about.clasohlson.com/en/', title: 'About us' },
  ];

  function message(lookup: object, stopReason = 'end_turn') {
    return {
      id: 'msg_test',
      type: 'message',
      role: 'assistant',
      model: 'claude-haiku-5-5',
      stop_reason: stopReason,
      stop_sequence: null,
      usage: { input_tokens: 1, output_tokens: 1 },
      content: [
        { type: 'text', text: 'Searching.' },
        {
          type: 'web_search_tool_result',
          tool_use_id: 'search_1',
          content: searchResults.map((result) => ({
            ...result,
            type: 'web_search_result',
            encrypted_content: 'x',
            page_age: null,
          })),
        },
        { type: 'text', text: JSON.stringify(lookup) },
      ],
    };
  }

  function serviceReturning(body: object) {
    const fetchMock = vi.fn<typeof fetch>(
      async () =>
        new Response(JSON.stringify(body), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
    );
    return new ReceiptEnrichmentService(
      new Anthropic({ apiKey: 'test-key', fetch: fetchMock, maxRetries: 0 }),
    );
  }

  beforeEach(() => {
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns what the search results back up', async () => {
    const service = serviceReturning(
      message({
        storeUrl: 'https://www.elkjop.no/drills',
        products: [
          {
            index: 0,
            category: 'Tools',
            brandUrl: 'https://bosch.no',
            productUrl: 'https://bosch.no/gsb-18v/',
            model: 'GSB 18V',
          },
        ],
      }),
    );

    await expect(service.enrich(request)).resolves.toEqual({
      storeUrl: 'https://www.elkjop.no',
      products: [
        {
          category: 'Tools',
          brandUrl: 'https://bosch.no',
          productUrl: 'https://www.bosch.no/gsb-18v',
          model: 'GSB 18V',
        },
      ],
    });
  });

  it('drops invented URLs and model numbers', async () => {
    const service = serviceReturning(
      message({
        storeUrl: 'https://elkjop-outlet.no',
        products: [
          {
            index: 0,
            category: null,
            // Searched, but not the brand's own domain.
            brandUrl: 'https://elkjop.no',
            productUrl: 'https://www.bosch.no/made-up',
            model: 'XYZ-999',
          },
        ],
      }),
    );

    await expect(service.enrich(request)).resolves.toEqual({
      storeUrl: null,
      products: [
        { category: null, brandUrl: null, productUrl: null, model: null },
      ],
    });
  });

  it('accepts a website when only its subdomain was in the results', async () => {
    const service = serviceReturning(
      message({ storeUrl: 'https://www.clasohlson.com', products: [] }),
    );

    await expect(
      service.enrich({ ...request, store: 'Clas Ohlson', products: [] }),
    ).resolves.toEqual({
      storeUrl: 'https://www.clasohlson.com',
      products: [],
    });
  });

  it('rejects an unfinished lookup', async () => {
    const service = serviceReturning(
      message({ storeUrl: null, products: [] }, 'max_tokens'),
    );

    await expect(service.enrich(request)).rejects.toBeInstanceOf(
      BadGatewayException,
    );
  });
});
