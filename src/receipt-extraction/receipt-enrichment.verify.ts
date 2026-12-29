import type {
  ReceiptEnrichment,
  ReceiptEnrichmentRequest,
  ReceiptLookup,
} from './receipt-enrichment.schema.js';

export interface SearchResult {
  url: string;
  title: string;
}

/** Keeps only the claims that the real search results back up. */
export function verifyLookup(
  request: ReceiptEnrichmentRequest,
  lookup: ReceiptLookup,
  results: readonly SearchResult[],
): ReceiptEnrichment {
  return {
    storeUrl: verifyWebsite(lookup.storeUrl, request.store, results),
    products: request.products.map((product, index) => {
      const found = lookup.products.find((entry) => entry.index === index);
      return {
        category: found?.category?.trim() || null,
        brandUrl: verifyWebsite(
          found?.brandUrl ?? null,
          product.brand,
          results,
        ),
        productUrl: verifyPage(found?.productUrl ?? null, results),
        model: product.model
          ? null
          : verifyModel(found?.model ?? null, results),
      };
    }),
  };
}

/** A website must be on a searched domain that carries the store or brand name. */
function verifyWebsite(
  claim: string | null,
  name: string | null,
  results: readonly SearchResult[],
): string | null {
  const url = toUrl(claim);
  if (!url || !name) {
    return null;
  }

  const host = withoutWww(url.hostname);
  // A searched subdomain such as about.example.com also proves that example.com exists.
  const wasSearched = results.some((result) => {
    const resultUrl = toUrl(result.url);
    return !!resultUrl && `.${resultUrl.hostname}`.endsWith(`.${host}`);
  });
  const names = [name, name.trim().split(/\s+/)[0] ?? ''].map(compact);
  const isNamedAfter = names.some(
    (part) => part.length >= 2 && compact(host).includes(part),
  );

  return wasSearched && isNamedAfter ? url.origin : null;
}

/** A product page must be exactly one of the search result pages. */
function verifyPage(
  claim: string | null,
  results: readonly SearchResult[],
): string | null {
  const page = toPageKey(claim);
  return page
    ? (results.find((result) => toPageKey(result.url) === page)?.url ?? null)
    : null;
}

function verifyModel(
  claim: string | null,
  results: readonly SearchResult[],
): string | null {
  const model = compact(claim ?? '');
  const isListed =
    model.length >= 3 &&
    results.some((result) =>
      [result.title, result.url].some((value) =>
        compact(value).includes(model),
      ),
    );
  return isListed ? (claim?.trim() ?? null) : null;
}

function toUrl(value: string | null): URL | null {
  const url = value ? URL.parse(value) : null;
  return url && /^https?:$/.test(url.protocol) ? url : null;
}

function toPageKey(value: string | null): string | null {
  const url = toUrl(value);
  return url
    ? `${withoutWww(url.hostname)}${url.pathname.replace(/\/$/, '')}${url.search}`
    : null;
}

function withoutWww(host: string): string {
  return host.replace(/^www\./, '');
}

function compact(value: string): string {
  return value
    .toLowerCase()
    .replace(/æ/g, 'ae')
    .replace(/ø/g, 'o')
    .replace(/å/g, 'a')
    .normalize('NFKD')
    .replace(/[^a-z0-9]/g, '');
}
