import { screen } from '@testing-library/react';
import { axe } from 'jest-axe';
import { MemoryAdminTokenStore } from '../auth/adminTokenStore';
import { aResource, FakeHub } from '../testing/fakeHub';
import { renderWithResources } from '../testing/renderWithResources';

const ONE = /^\/api\/resource\/[^/]+$/;

describe('ResourceDetailPage', () => {
  it('shows an approved resource with its fields', async () => {
    const resource = aResource({
      title: 'Trans Legal Clinic',
      kind: 'legal',
      location: 'Online',
      link: 'https://example.org/clinic',
      description: 'Name change help.',
    });
    const hub = new FakeHub().on('GET', ONE, { status: 200, body: resource });
    renderWithResources({ path: `/resources/${resource.id}`, hub });

    expect(await screen.findByRole('heading', { level: 1, name: 'Trans Legal Clinic' })).toBeInTheDocument();
    expect(screen.getByText('Legal')).toBeInTheDocument();
    expect(screen.getByText('Online')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /example\.org\/clinic/ })).toHaveAttribute('rel', 'noopener noreferrer');
    expect(screen.getByText('Name change help.')).toBeInTheDocument();
    expect(hub.requests[0].url.pathname).toBe(`/api/resource/${resource.id}`);
    expect(hub.requests[0].headers.Authorization).toBeUndefined();
  });

  it('says not found for a pending, rejected or unknown id', async () => {
    const hub = new FakeHub().on('GET', ONE, { status: 404, body: { error: 'not_found' } });
    renderWithResources({ path: '/resources/unknown', hub });
    expect(await screen.findByRole('heading', { level: 1, name: 'Resource not found' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to all resources' })).toHaveAttribute('href', '/resources');
  });

  it('lets a signed-in moderator see a pending resource', async () => {
    const tokenStore = new MemoryAdminTokenStore();
    tokenStore.write('secret');
    const resource = aResource({ status: 'pending', title: 'Waiting' });
    const hub = new FakeHub().on('GET', ONE, { status: 200, body: resource });
    renderWithResources({ path: `/resources/${resource.id}`, hub, tokenStore });

    expect(await screen.findByText(/is pending and is not shown to the public/)).toBeInTheDocument();
    expect(hub.requests[0].headers.Authorization).toBe('Bearer secret');
  });

  it('has no axe violations', async () => {
    const resource = aResource({ link: 'https://example.org', description: 'About text' });
    const hub = new FakeHub().on('GET', ONE, { status: 200, body: resource });
    const { container } = renderWithResources({ path: `/resources/${resource.id}`, hub });
    await screen.findByRole('heading', { level: 1 });
    expect(await axe(container)).toHaveNoViolations();
  });
});
