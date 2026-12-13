import { aResource, FakeHub, HUB_URL } from '../testing/fakeHub';
import { hubBaseUrl, DEFAULT_HUB_URL } from './hubConfig';
import { HubApiError } from './hubApiError';
import { ResourceApiClient } from './resourceApiClient';

const setup = () => {
  const hub = new FakeHub();
  return { hub, client: new ResourceApiClient(`${HUB_URL}/`, hub.fetch) };
};

describe('ResourceApiClient', () => {
  it('lists with q, kind and status as query parameters and the admin token as a bearer header', async () => {
    const { hub, client } = setup();
    const listing = { items: [aResource()], total: 1 };
    hub.on('GET', /^\/api\/resource$/, { status: 200, body: listing });

    await expect(client.list({ q: '  trans clinic ', kind: 'medical', status: 'pending' }, 'secret')).resolves.toEqual(listing);

    const [request] = hub.requests;
    expect(request.url.toString()).toBe(`${HUB_URL}/api/resource?q=trans+clinic&kind=medical&status=pending`);
    expect(request.headers.Authorization).toBe('Bearer secret');
  });

  it('sends no query string or Authorization header when there is nothing to send', async () => {
    const { hub, client } = setup();
    hub.on('GET', /^\/api\/resource$/, { status: 200, body: { items: [], total: 0 } });
    await client.list();
    expect(hub.requests[0].url.search).toBe('');
    expect(hub.requests[0].headers.Authorization).toBeUndefined();
  });

  it('posts a submission as JSON', async () => {
    const { hub, client } = setup();
    const stored = aResource({ status: 'pending', title: 'Clinic' });
    hub.on('POST', /^\/api\/resource$/, { status: 201, body: stored });

    await expect(client.submit({ title: 'Clinic', kind: 'medical' })).resolves.toEqual(stored);
    expect(hub.requests[0].body).toEqual({ title: 'Clinic', kind: 'medical' });
    expect(hub.requests[0].headers['Content-Type']).toBe('application/json');
  });

  it('gets one resource by an encoded id', async () => {
    const { hub, client } = setup();
    hub.on('GET', /^\/api\/resource\/.+$/, { status: 200, body: aResource() });
    await client.get('a/b');
    expect(hub.requests[0].url.pathname).toBe('/api/resource/a%2Fb');
  });

  it.each(['approve', 'reject'] as const)('posts the %s decision with the token', async (decision) => {
    const { hub, client } = setup();
    hub.on('POST', /\/(approve|reject)$/, { status: 200, body: aResource() });
    await client.decide('id-1', decision, 'secret');
    expect(hub.requests[0].url.pathname).toBe(`/api/resource/id-1/${decision}`);
    expect(hub.requests[0].headers.Authorization).toBe('Bearer secret');
  });

  it('throws a HubApiError carrying the status, code and validation details', async () => {
    const { hub, client } = setup();
    hub.on('POST', /^\/api\/resource$/, {
      status: 400,
      body: { error: 'validation', details: [{ path: '/title', keyword: 'minLength', message: 'too short' }, 'junk'] },
    });

    const error = await client.submit({ title: 'x', kind: 'legal' }).catch((caught) => caught);
    expect(error).toBeInstanceOf(HubApiError);
    expect(error).toMatchObject({ status: 400, code: 'validation', isValidation: true });
    expect(error.details).toEqual([{ path: '/title', message: 'too short' }]);
  });

  it.each([
    [401, 'isUnauthorized'],
    [404, 'isNotFound'],
    [409, 'isConflict'],
  ] as const)('flags %i as %s', async (status, flag) => {
    const { hub, client } = setup();
    hub.on('GET', /.*/, { status, body: { error: 'x' } });
    const error = await client.get('id').catch((caught) => caught);
    expect(error[flag]).toBe(true);
  });

  it('keeps a generic code when the error body is not JSON', async () => {
    const { hub, client } = setup();
    hub.on('GET', /.*/, { status: 502 });
    await expect(client.get('id')).rejects.toMatchObject({ status: 502, code: 'http_error' });
  });

  it('turns a network failure into status 0, code network', async () => {
    const { hub, client } = setup();
    hub.failNetwork('GET', /.*/);
    await expect(client.list()).rejects.toMatchObject({ status: 0, code: 'network' });
  });
});

describe('hubBaseUrl', () => {
  it('defaults to the local hub', () => {
    expect(hubBaseUrl({})).toBe(DEFAULT_HUB_URL);
    expect(hubBaseUrl({ REACT_APP_HUB_URL: '  ' })).toBe(DEFAULT_HUB_URL);
  });

  it('uses REACT_APP_HUB_URL without trailing slashes', () => {
    expect(hubBaseUrl({ REACT_APP_HUB_URL: 'https://hub.staging.grandkru.com//' })).toBe('https://hub.staging.grandkru.com');
  });
});
