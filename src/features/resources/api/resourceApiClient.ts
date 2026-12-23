import {
  ModerationDecision,
  Resource,
  ResourceListing,
  ResourceQuery,
  ResourceSubmission,
} from '../domain/resource';
import { HubApiError } from './hubApiError';

/** The subset of window.fetch the client needs; tests pass a fake. */
export type FetchFunction = (input: string, init?: RequestInit) => Promise<Response>;

/** What the screens need from the hub. */
export interface ResourceApi {
  list(query?: ResourceQuery, adminToken?: string): Promise<ResourceListing>;
  get(id: string, adminToken?: string): Promise<Resource>;
  submit(submission: ResourceSubmission): Promise<Resource>;
  decide(id: string, decision: ModerationDecision, adminToken: string): Promise<Resource>;
}

const COLLECTION_PATH = '/api/resource';

/**
 * ResourceApiClient talks to the hub's Resource endpoints over HTTP (see the
 * contract in hub-framework/conformance/README.md). Every failure is thrown
 * as a HubApiError.
 */
export class ResourceApiClient implements ResourceApi {
  private readonly baseUrl: string;

  private readonly fetchFn: FetchFunction;

  constructor(baseUrl: string, fetchFn: FetchFunction) {
    this.baseUrl = baseUrl.replace(/\/+$/, '');
    this.fetchFn = fetchFn;
  }

  list(query: ResourceQuery = {}, adminToken?: string): Promise<ResourceListing> {
    const params = new URLSearchParams();
    if (query.q && query.q.trim() !== '') params.set('q', query.q.trim());
    if (query.kind) params.set('kind', query.kind);
    if (query.status) params.set('status', query.status);
    const search = params.toString();
    return this.request<ResourceListing>(
      'GET',
      `${COLLECTION_PATH}${search ? `?${search}` : ''}`,
      { adminToken }
    );
  }

  get(id: string, adminToken?: string): Promise<Resource> {
    return this.request<Resource>('GET', `${COLLECTION_PATH}/${encodeURIComponent(id)}`, { adminToken });
  }

  submit(submission: ResourceSubmission): Promise<Resource> {
    return this.request<Resource>('POST', COLLECTION_PATH, { body: submission });
  }

  decide(id: string, decision: ModerationDecision, adminToken: string): Promise<Resource> {
    return this.request<Resource>(
      'POST',
      `${COLLECTION_PATH}/${encodeURIComponent(id)}/${decision}`,
      { adminToken }
    );
  }

  private async request<T>(
    method: string,
    path: string,
    options: { adminToken?: string; body?: unknown }
  ): Promise<T> {
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (options.body !== undefined) headers['Content-Type'] = 'application/json';
    if (options.adminToken) headers.Authorization = `Bearer ${options.adminToken}`;

    let response: Response;
    try {
      response = await this.fetchFn(`${this.baseUrl}${path}`, {
        method,
        headers,
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
      });
    } catch (cause) {
      throw HubApiError.network(cause);
    }
    if (!response.ok) throw await HubApiError.fromResponse(response);
    return (await response.json()) as T;
  }
}
