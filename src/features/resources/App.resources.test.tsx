import { render, screen } from '@testing-library/react';
import App from '../../App';

/**
 * Integration through the real App: BrowserRouter, the default services
 * (ResourceApiClient over window.fetch, sessionStorage token store) and the
 * hub URL from the environment.
 */
describe('App resource routes', () => {
  const originalFetch = window.fetch;

  afterEach(() => {
    window.fetch = originalFetch;
    window.history.pushState({}, '', '/');
  });

  it('serves the resource list at /resources and calls the hub at the default URL', async () => {
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ items: [], total: 0 }),
    });
    window.fetch = fetchMock as unknown as typeof window.fetch;
    window.history.pushState({}, '', '/resources?q=clinic');

    render(<App />);

    expect(await screen.findByRole('heading', { level: 1, name: 'Community resources' })).toBeInTheDocument();
    expect(await screen.findByText('0 resources found')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:8080/api/resource?q=clinic',
      expect.objectContaining({ method: 'GET' })
    );
  });

  it('serves the submit form at /resources/new rather than as a resource id', () => {
    window.history.pushState({}, '', '/resources/new');
    render(<App />);
    expect(screen.getByRole('heading', { level: 1, name: 'Submit a resource' })).toBeInTheDocument();
  });

  it('keeps the existing home page', () => {
    render(<App />);
    expect(screen.getByText(/WE'RE QUEER GLOBAL/i)).toBeInTheDocument();
  });
});
