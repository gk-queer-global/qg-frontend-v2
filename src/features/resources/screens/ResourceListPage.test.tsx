import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'jest-axe';
import { aResource, FakeHub } from '../testing/fakeHub';
import { renderWithResources } from '../testing/renderWithResources';
import { queryFromSearch, searchFromQuery } from './ResourceListPage';

const LIST = /^\/api\/resource$/;

describe('ResourceListPage', () => {
  it('shows approved resources newest first as the hub returns them, with a count', async () => {
    const hub = new FakeHub().on('GET', LIST, {
      status: 200,
      body: {
        items: [
          aResource({ title: 'Trans Health Clinic', kind: 'medical', location: 'Albany', description: 'Free care' }),
          aResource({ title: 'Queer Housing Co-op', kind: 'housing' }),
        ],
        total: 2,
      },
    });
    renderWithResources({ path: '/resources', hub });

    expect(await screen.findByText('2 resources found')).toBeInTheDocument();
    const list = screen.getByRole('list', { name: 'Resources' });
    const titles = within(list).getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent);
    expect(titles).toEqual(['Trans Health Clinic', 'Queer Housing Co-op']);
    expect(screen.getByText('Medical · Albany')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Trans Health Clinic' })).toHaveAttribute(
      'href',
      expect.stringMatching(/^\/resources\/[0-9a-f-]+$/)
    );
    expect(hub.requests[0].url.search).toBe('');
  });

  it('searches by words and kind through the URL, so the search is linkable', async () => {
    const hub = new FakeHub().on('GET', LIST, { status: 200, body: { items: [], total: 0 } });
    const { location } = renderWithResources({ path: '/resources', hub });
    await screen.findByText('0 resources found');

    userEvent.type(screen.getByLabelText('Search'), 'legal aid');
    userEvent.selectOptions(screen.getByLabelText('Kind'), 'legal');
    userEvent.click(screen.getByRole('button', { name: 'Search' }));

    await waitFor(() => expect(hub.requests).toHaveLength(2));
    expect(location.pathname).toBe('/resources');
    expect(location.search).toBe('?q=legal+aid&kind=legal');
    expect(hub.requests[1].url.search).toBe('?q=legal+aid&kind=legal');
    expect(await screen.findByText(/No resources match/)).toBeInTheDocument();
  });

  it('starts from filters already in the URL', async () => {
    const hub = new FakeHub().on('GET', LIST, { status: 200, body: { items: [], total: 0 } });
    renderWithResources({ path: '/resources?q=clinic&kind=medical&kind=bogus', hub });
    await screen.findByText('0 resources found');
    expect(screen.getByLabelText('Search')).toHaveValue('clinic');
    expect(screen.getByLabelText('Kind')).toHaveValue('medical');
    expect(hub.requests[0].url.search).toBe('?q=clinic&kind=medical');
  });

  it('explains a failure without technical detail', async () => {
    const hub = new FakeHub().failNetwork('GET', LIST);
    renderWithResources({ path: '/resources', hub });
    expect(await screen.findByRole('alert')).toHaveTextContent('We could not reach the resource directory');
  });

  it('has no axe violations', async () => {
    const hub = new FakeHub().on('GET', LIST, {
      status: 200,
      body: { items: [aResource({ description: 'Peer support group' })], total: 1 },
    });
    const { container } = renderWithResources({ path: '/resources', hub });
    await screen.findByText('1 resource found');
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe('list query string', () => {
  it('round-trips and drops unknown kinds and blank words', () => {
    expect(queryFromSearch('?q=%20&kind=spaceship')).toEqual({});
    expect(searchFromQuery({})).toBe('');
    expect(queryFromSearch(searchFromQuery({ q: 'a b', kind: 'event' }))).toEqual({ q: 'a b', kind: 'event' });
  });
});
