import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'jest-axe';
import { aResource, FakeHub } from '../testing/fakeHub';
import { renderWithResources } from '../testing/renderWithResources';

const COLLECTION = /^\/api\/resource$/;

describe('SubmitResourcePage', () => {
  it('blocks an invalid submission client-side and focuses an error summary linking to each field', async () => {
    const hub = new FakeHub();
    renderWithResources({ path: '/resources/new', hub });

    userEvent.type(screen.getByLabelText(/^Title/), 'ab');
    userEvent.type(screen.getByLabelText(/^Website link/), 'http://insecure.example');
    userEvent.click(screen.getByRole('button', { name: 'Submit resource' }));

    const summary = await screen.findByRole('alert');
    await waitFor(() => expect(summary).toHaveFocus());
    expect(screen.getByRole('link', { name: 'Title must be at least 3 characters.' })).toHaveAttribute('href', '#resource-title');
    expect(screen.getByRole('link', { name: 'Kind is required.' })).toHaveAttribute('href', '#resource-kind');
    expect(screen.getByRole('link', { name: 'Link must start with https://.' })).toBeInTheDocument();
    expect(screen.getByLabelText(/^Title/)).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText(/^Title/)).toHaveAccessibleDescription('3 to 200 characters. Title must be at least 3 characters.');
    expect(hub.requests).toHaveLength(0);
  });

  it('checks a field when it loses focus (React 17 listens for focusout) and clears the error once fixed', () => {
    renderWithResources({ path: '/resources/new' });
    const title = screen.getByLabelText(/^Title/);
    userEvent.type(title, 'ab');
    fireEvent.focusOut(title);
    expect(screen.getByText('Title must be at least 3 characters.')).toBeInTheDocument();
    userEvent.type(title, 'c');
    fireEvent.focusOut(title);
    expect(screen.queryByText('Title must be at least 3 characters.')).not.toBeInTheDocument();
  });

  it('posts a trimmed submission without empty fields and confirms it is pending review', async () => {
    const hub = new FakeHub().on('POST', COLLECTION, (request) => ({
      status: 201,
      body: aResource({ ...(request.body as object), status: 'pending' }),
    }));
    renderWithResources({ path: '/resources/new', hub });

    userEvent.type(screen.getByLabelText(/^Title/), '  Trans Health Clinic  ');
    userEvent.selectOptions(screen.getByLabelText(/^Kind/), 'medical');
    userEvent.type(screen.getByLabelText(/^Website link/), 'https://clinic.example');
    userEvent.click(screen.getByRole('button', { name: 'Submit resource' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Thank you for your submission' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('“Trans Health Clinic” was received and is waiting for a moderator');
    expect(hub.requests[0].body).toEqual({ title: 'Trans Health Clinic', kind: 'medical', link: 'https://clinic.example' });

    userEvent.click(screen.getByRole('button', { name: 'Submit another resource' }));
    expect(screen.getByLabelText(/^Title/)).toHaveValue('');
  });

  it('shows the hub validation details on the matching fields', async () => {
    const hub = new FakeHub().on('POST', COLLECTION, {
      status: 400,
      body: { error: 'validation', details: [{ path: '/title', message: 'already listed' }, { path: '', message: 'body problem' }] },
    });
    renderWithResources({ path: '/resources/new', hub });
    userEvent.type(screen.getByLabelText(/^Title/), 'Duplicate');
    userEvent.selectOptions(screen.getByLabelText(/^Kind/), 'event');
    userEvent.click(screen.getByRole('button', { name: 'Submit resource' }));

    expect(await screen.findByRole('link', { name: 'Title: already listed' })).toBeInTheDocument();
    expect(screen.getByText('body problem')).toBeInTheDocument();
  });

  it('explains a network failure', async () => {
    const hub = new FakeHub().failNetwork('POST', COLLECTION);
    renderWithResources({ path: '/resources/new', hub });
    userEvent.type(screen.getByLabelText(/^Title/), 'Valid title');
    userEvent.selectOptions(screen.getByLabelText(/^Kind/), 'event');
    userEvent.click(screen.getByRole('button', { name: 'Submit resource' }));
    expect(await screen.findByText(/could not reach the resource directory/)).toBeInTheDocument();
  });

  it('has no axe violations, including with errors shown', async () => {
    const { container } = renderWithResources({ path: '/resources/new' });
    expect(await axe(container)).toHaveNoViolations();
    userEvent.click(screen.getByRole('button', { name: 'Submit resource' }));
    await screen.findByRole('alert');
    expect(await axe(container)).toHaveNoViolations();
  });
});
