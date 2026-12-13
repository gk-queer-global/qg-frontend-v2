import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'jest-axe';
import { MemoryAdminTokenStore } from '../auth/adminTokenStore';
import { aResource, FakeHub } from '../testing/fakeHub';
import { renderWithResources } from '../testing/renderWithResources';

const LIST = /^\/api\/resource$/;
const DECIDE = /^\/api\/resource\/[^/]+\/(approve|reject)$/;

const signedIn = () => {
  const store = new MemoryAdminTokenStore();
  store.write('secret');
  return store;
};

describe('AdminQueuePage', () => {
  it('asks for the token, then lists pending resources with it', async () => {
    const pending = aResource({ status: 'pending', title: 'Needs review' });
    const hub = new FakeHub().on('GET', LIST, { status: 200, body: { items: [pending], total: 1 } });
    const { tokenStore } = renderWithResources({ path: '/admin/resources', hub });

    userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Enter the admin token.');
    expect(hub.requests).toHaveLength(0);

    userEvent.type(screen.getByLabelText('Admin token'), 'secret');
    userEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('heading', { name: 'Needs review' })).toBeInTheDocument();
    expect(tokenStore.read()).toBe('secret');
    expect(hub.requests[0].url.search).toBe('?status=pending');
    expect(hub.requests[0].headers.Authorization).toBe('Bearer secret');
  });

  it('approves a resource, removes it from the queue and announces it', async () => {
    const first = aResource({ status: 'pending', title: 'First' });
    const second = aResource({ status: 'pending', title: 'Second' });
    const hub = new FakeHub()
      .on('GET', LIST, { status: 200, body: { items: [first, second], total: 2 } })
      .on('POST', DECIDE, { status: 200, body: { ...first, status: 'approved' } });
    renderWithResources({ path: '/admin/resources', hub, tokenStore: signedIn() });

    userEvent.click(await screen.findByRole('button', { name: 'Approve First' }));

    await waitFor(() => expect(screen.queryByRole('heading', { name: 'First' })).not.toBeInTheDocument());
    expect(screen.getByRole('status')).toHaveTextContent('Approved “First”.');
    expect(within(screen.getByRole('list', { name: 'Pending resources' })).getAllByRole('listitem')).toHaveLength(1);
    expect(hub.requestsTo('POST', DECIDE)[0].url.pathname).toBe(`/api/resource/${first.id}/approve`);
  });

  it('rejects a resource', async () => {
    const item = aResource({ status: 'pending', title: 'Spam' });
    const hub = new FakeHub()
      .on('GET', LIST, { status: 200, body: { items: [item], total: 1 } })
      .on('POST', DECIDE, { status: 200, body: { ...item, status: 'rejected' } });
    renderWithResources({ path: '/admin/resources', hub, tokenStore: signedIn() });

    userEvent.click(await screen.findByRole('button', { name: 'Reject Spam' }));
    expect(await screen.findByText('Nothing is waiting for review.')).toBeInTheDocument();
    expect(hub.requestsTo('POST', DECIDE)[0].url.pathname).toBe(`/api/resource/${item.id}/reject`);
  });

  it('signs the moderator out when the hub refuses the token', async () => {
    const hub = new FakeHub().on('GET', LIST, { status: 401, body: { error: 'unauthorized' } });
    const tokenStore = signedIn();
    renderWithResources({ path: '/admin/resources', hub, tokenStore });

    expect(await screen.findByRole('alert')).toHaveTextContent('That admin token was not accepted.');
    expect(screen.getByLabelText('Admin token')).toBeInTheDocument();
    expect(tokenStore.read()).toBeNull();
  });

  it('reloads and explains when a resource was already decided elsewhere', async () => {
    const item = aResource({ status: 'pending', title: 'Raced' });
    let lists = 0;
    const hub = new FakeHub()
      .on('GET', LIST, () => {
        lists += 1;
        return { status: 200, body: lists === 1 ? { items: [item], total: 1 } : { items: [], total: 0 } };
      })
      .on('POST', DECIDE, { status: 409, body: { error: 'not_pending' } });
    renderWithResources({ path: '/admin/resources', hub, tokenStore: signedIn() });

    userEvent.click(await screen.findByRole('button', { name: 'Approve Raced' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('That resource has already been reviewed.');
    expect(await screen.findByText('Nothing is waiting for review.')).toBeInTheDocument();
  });

  it('shows rejected resources without actions, and signs out', async () => {
    const hub = new FakeHub().on('GET', LIST, (request) => ({
      status: 200,
      body:
        request.url.searchParams.get('status') === 'rejected'
          ? { items: [aResource({ status: 'rejected', title: 'Old spam' })], total: 1 }
          : { items: [], total: 0 },
    }));
    const tokenStore = signedIn();
    renderWithResources({ path: '/admin/resources', hub, tokenStore });
    await screen.findByText('Nothing is waiting for review.');

    userEvent.selectOptions(screen.getByLabelText('Show'), 'rejected');
    expect(await screen.findByRole('heading', { name: 'Old spam' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Approve/ })).not.toBeInTheDocument();

    userEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(screen.getByLabelText('Admin token')).toBeInTheDocument();
    expect(tokenStore.read()).toBeNull();
  });

  it('has no axe violations signed out or with a queue', async () => {
    const signedOut = renderWithResources({ path: '/admin/resources' });
    expect(await axe(signedOut.container)).toHaveNoViolations();
    signedOut.unmount();

    const hub = new FakeHub().on('GET', LIST, {
      status: 200,
      body: { items: [aResource({ status: 'pending', title: 'Check me', description: 'text' })], total: 1 },
    });
    const { container } = renderWithResources({ path: '/admin/resources', hub, tokenStore: signedIn() });
    await screen.findByRole('heading', { name: 'Check me' });
    expect(await axe(container)).toHaveNoViolations();
  });
});
