import React, { FC } from 'react';
import { Link, useParams } from 'react-router-dom';
import { HubApiError } from '../api/hubApiError';
import { kindLabel } from '../domain/resourceKind';
import { useAdminSession, useResourceApi } from '../ResourceServices';
import { loadKey, useAsync } from '../useAsync';
import { errorMessage } from './errorMessage';
import { resourcePaths } from './routes';
import { Notice, Page } from './styles.css';

const formatDate = (iso: string): string => {
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? iso
    : date.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
};

/**
 * One resource. The public sees approved resources only; a signed-in
 * moderator sees any status, so a pending submission can be reviewed in full.
 */
const ResourceDetailPage: FC = () => {
  const { id } = useParams<{ id: string }>();
  const api = useResourceApi();
  const { token } = useAdminSession();
  const { state } = useAsync(() => api.get(id, token ?? undefined), loadKey(id, token));

  if (state.status === 'loading') {
    return (
      <Page>
        <p role="status">Loading resource…</p>
      </Page>
    );
  }

  if (state.status === 'error') {
    const notFound = state.error instanceof HubApiError && state.error.isNotFound;
    return (
      <Page>
        <h1>{notFound ? 'Resource not found' : 'Resource unavailable'}</h1>
        <Notice tone="error" role="alert">
          {notFound
            ? 'This resource does not exist or has not been approved yet.'
            : errorMessage(state.error)}
        </Notice>
        <Link to={resourcePaths.list}>Back to all resources</Link>
      </Page>
    );
  }

  const resource = state.data;
  return (
    <Page>
      <p>
        <Link to={resourcePaths.list}>Back to all resources</Link>
      </p>
      <h1>{resource.title}</h1>
      {resource.status !== 'approved' ? (
        <Notice tone="info">This resource is {resource.status} and is not shown to the public.</Notice>
      ) : null}
      <dl>
        <dt>Kind</dt>
        <dd>{kindLabel(resource.kind)}</dd>
        {resource.location ? (
          <>
            <dt>Location</dt>
            <dd>{resource.location}</dd>
          </>
        ) : null}
        {resource.link ? (
          <>
            <dt>Website</dt>
            <dd>
              <a href={resource.link} rel="noopener noreferrer" target="_blank">
                {resource.link}
                <span> (opens in a new tab)</span>
              </a>
            </dd>
          </>
        ) : null}
        <dt>Listed</dt>
        <dd>
          <time dateTime={resource.createdAt}>{formatDate(resource.createdAt)}</time>
        </dd>
      </dl>
      {resource.description ? (
        <section aria-labelledby="resource-description-heading">
          <h2 id="resource-description-heading">About this resource</h2>
          <p style={{ whiteSpace: 'pre-line' }}>{resource.description}</p>
        </section>
      ) : null}
    </Page>
  );
};

export default ResourceDetailPage;
