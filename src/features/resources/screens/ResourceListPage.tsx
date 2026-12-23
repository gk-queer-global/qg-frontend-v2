import React, { FC, FormEvent, useEffect, useState } from 'react';
import { Link, useHistory, useLocation } from 'react-router-dom';
import { ResourceQuery } from '../domain/resource';
import { isResourceKind, kindLabel, RESOURCE_KINDS } from '../domain/resourceKind';
import { useResourceApi } from '../ResourceServices';
import { loadKey, useAsync } from '../useAsync';
import { errorMessage } from './errorMessage';
import ResourceSummary from './ResourceSummary';
import { resourcePaths } from './routes';
import { Button, Field, Notice, Page, ResultList, Toolbar } from './styles.css';

/** Reads the list filters from the URL query string, so searches are linkable. */
export const queryFromSearch = (search: string): ResourceQuery => {
  const params = new URLSearchParams(search);
  const query: ResourceQuery = {};
  const q = params.get('q');
  if (q && q.trim() !== '') query.q = q.trim();
  const kind = params.get('kind');
  if (isResourceKind(kind)) query.kind = kind;
  return query;
};

/** Writes list filters as a query string ("" when there are none). */
export const searchFromQuery = (query: ResourceQuery): string => {
  const params = new URLSearchParams();
  if (query.q) params.set('q', query.q);
  if (query.kind) params.set('kind', query.kind);
  const text = params.toString();
  return text ? `?${text}` : '';
};

const countText = (total: number): string =>
  total === 1 ? '1 resource found' : `${total} resources found`;

/** Public list of approved resources with word search and a kind filter. */
const ResourceListPage: FC = () => {
  const api = useResourceApi();
  const location = useLocation();
  const history = useHistory();
  const query = queryFromSearch(location.search);
  const [words, setWords] = useState(query.q ?? '');
  const [kind, setKind] = useState<string>(query.kind ?? '');

  useEffect(() => {
    setWords(query.q ?? '');
    setKind(query.kind ?? '');
  }, [query.q, query.kind]);

  const { state } = useAsync(() => api.list(query), loadKey(query.q, query.kind));

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const next: ResourceQuery = {};
    if (words.trim() !== '') next.q = words.trim();
    if (isResourceKind(kind)) next.kind = kind;
    history.push(`${resourcePaths.list}${searchFromQuery(next)}`);
  };

  return (
    <Page>
      <h1>Community resources</h1>
      <p>
        Medical, legal, housing and other resources shared by the community.{' '}
        <Link to={resourcePaths.submit}>Submit a resource</Link>
      </p>

      <form role="search" aria-label="Search resources" onSubmit={onSubmit}>
        <Toolbar>
          <Field>
            <label htmlFor="resource-search-words">Search</label>
            <input
              id="resource-search-words"
              type="search"
              name="q"
              value={words}
              onChange={(event) => setWords(event.target.value)}
            />
          </Field>
          <Field>
            <label htmlFor="resource-search-kind">Kind</label>
            <select
              id="resource-search-kind"
              name="kind"
              value={kind}
              onChange={(event) => setKind(event.target.value)}
            >
              <option value="">All kinds</option>
              {RESOURCE_KINDS.map((value) => (
                <option key={value} value={value}>
                  {kindLabel(value)}
                </option>
              ))}
            </select>
          </Field>
          <Field>
            <Button type="submit">Search</Button>
          </Field>
        </Toolbar>
      </form>

      <div role="status" aria-live="polite">
        {state.status === 'loading' ? 'Loading resources…' : null}
        {state.status === 'success' ? countText(state.data.total) : null}
      </div>

      {state.status === 'error' ? (
        <Notice tone="error" role="alert">
          {errorMessage(state.error)}
        </Notice>
      ) : null}

      {state.status === 'success' && state.data.items.length > 0 ? (
        <ResultList aria-label="Resources">
          {state.data.items.map((item) => (
            <li key={item.id}>
              <ResourceSummary resource={item} />
            </li>
          ))}
        </ResultList>
      ) : null}

      {state.status === 'success' && state.data.items.length === 0 ? (
        <p>No resources match. Try fewer words or another kind.</p>
      ) : null}
    </Page>
  );
};

export default ResourceListPage;
