/** One problem the hub reported for a submission. */
export interface HubErrorDetail {
  /** JSON pointer of the offending field ("/title"), or "" for the body. */
  path: string;
  message: string;
}

/**
 * An error answer from the hub: its HTTP status, the short code from
 * `{"error": "<code>"}` and, for validation failures, the details list. A
 * network failure has status 0 and code "network".
 */
export class HubApiError extends Error {
  readonly status: number;

  readonly code: string;

  readonly details: HubErrorDetail[];

  constructor(status: number, code: string, details: HubErrorDetail[] = [], message?: string) {
    super(message ?? `hub answered ${status} (${code})`);
    this.name = 'HubApiError';
    this.status = status;
    this.code = code;
    this.details = details;
    Object.setPrototypeOf(this, HubApiError.prototype);
  }

  get isUnauthorized(): boolean {
    return this.status === 401;
  }

  get isNotFound(): boolean {
    return this.status === 404;
  }

  get isConflict(): boolean {
    return this.status === 409;
  }

  get isValidation(): boolean {
    return this.status === 400;
  }

  /** Builds an error from a non-2xx response, tolerating any body. */
  static async fromResponse(response: Response): Promise<HubApiError> {
    let code = 'http_error';
    let details: HubErrorDetail[] = [];
    try {
      const body = await response.json();
      if (body && typeof body.error === 'string') code = body.error;
      if (body && Array.isArray(body.details)) {
        details = body.details
          .filter((entry: unknown) => entry && typeof entry === 'object')
          .map((entry: { path?: unknown; message?: unknown }) => ({
            path: typeof entry.path === 'string' ? entry.path : '',
            message: typeof entry.message === 'string' ? entry.message : 'invalid value',
          }));
      }
    } catch {
      // Not JSON: keep the generic code.
    }
    return new HubApiError(response.status, code, details);
  }

  /** Wraps a fetch rejection (offline, DNS, CORS). */
  static network(cause: unknown): HubApiError {
    const reason = cause instanceof Error ? cause.message : String(cause);
    return new HubApiError(0, 'network', [], `could not reach the hub: ${reason}`);
  }
}
