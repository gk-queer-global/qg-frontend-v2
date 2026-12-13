import { FetchFunction } from '../api/resourceApiClient';
import { Resource } from '../domain/resource';

/** A request the fake hub received. */
export interface RecordedRequest {
  method: string;
  url: URL;
  headers: Record<string, string>;
  body: unknown;
}

/** What a route answers. */
export interface FakeResponse {
  status: number;
  body?: unknown;
}

type Responder = (request: RecordedRequest) => FakeResponse | Promise<FakeResponse>;

interface Route {
  method: string;
  pattern: RegExp;
  respond: Responder;
}

export const HUB_URL = 'http://hub.test';

/**
 * FakeHub stands in for window.fetch in screen and client tests: routes
 * matched by method and path, every request recorded. An unmatched request
 * answers 599 so a test fails loudly instead of hanging.
 */
export class FakeHub {
  readonly requests: RecordedRequest[] = [];

  private routes: Route[] = [];

  on(method: string, pattern: RegExp, respond: Responder | FakeResponse): this {
    const responder: Responder = typeof respond === 'function' ? respond : () => respond;
    this.routes.unshift({ method, pattern, respond: responder });
    return this;
  }

  failNetwork(method: string, pattern: RegExp): this {
    return this.on(method, pattern, () => {
      throw new TypeError('Failed to fetch');
    });
  }

  requestsTo(method: string, pattern: RegExp): RecordedRequest[] {
    return this.requests.filter((request) => request.method === method && pattern.test(request.url.pathname));
  }

  readonly fetch: FetchFunction = async (input, init = {}) => {
    const method = (init.method ?? 'GET').toUpperCase();
    const url = new URL(input);
    const headers = { ...(init.headers as Record<string, string> | undefined) };
    const body = typeof init.body === 'string' ? JSON.parse(init.body) : undefined;
    const request: RecordedRequest = { method, url, headers, body };
    this.requests.push(request);
    const route = this.routes.find((candidate) => candidate.method === method && candidate.pattern.test(url.pathname));
    const answer = route ? await route.respond(request) : { status: 599, body: { error: 'no_fake_route' } };
    return jsonResponse(answer);
  };
}

/** A minimal Response for jsdom, which has no fetch implementation. */
const jsonResponse = ({ status, body }: FakeResponse): Response => {
  const text = body === undefined ? '' : JSON.stringify(body);
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => JSON.parse(text),
    text: async () => text,
  } as Response;
};

let counter = 0;

/** A stored resource with sensible defaults. */
export const aResource = (overrides: Partial<Resource> = {}): Resource => {
  counter += 1;
  return {
    id: `00000000-0000-4000-8000-${String(counter).padStart(12, '0')}`,
    title: `Resource ${counter}`,
    kind: 'community',
    status: 'approved',
    createdAt: '2026-12-01T12:00:00.000Z',
    updatedAt: '2026-12-01T12:00:00.000Z',
    ...overrides,
  };
};
