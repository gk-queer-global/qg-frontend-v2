import React, { FC } from 'react';
import { Link } from 'react-router-dom';
import { Resource } from '../domain/resource';
import { kindLabel } from '../domain/resourceKind';
import { resourcePaths } from './routes';
import { Card, Meta } from './styles.css';

const SNIPPET_LENGTH = 220;

const snippet = (text: string): string =>
  text.length > SNIPPET_LENGTH ? `${text.slice(0, SNIPPET_LENGTH).trimEnd()}…` : text;

export interface ResourceSummaryProps {
  resource: Resource;
  /** Heading level of the title, so the card fits the page outline. */
  headingLevel?: 2 | 3;
  showStatus?: boolean;
}

/** A resource in a list: linked title, kind, location and a description snippet. */
const ResourceSummary: FC<ResourceSummaryProps> = ({ resource, headingLevel = 2, showStatus = false, children }) => {
  const Heading = headingLevel === 2 ? 'h2' : 'h3';
  const titleId = `resource-${resource.id}-title`;
  return (
    <Card aria-labelledby={titleId}>
      <Heading id={titleId}>
        <Link to={resourcePaths.detail(resource.id)}>{resource.title}</Link>
      </Heading>
      <Meta>
        {kindLabel(resource.kind)}
        {resource.location ? ` · ${resource.location}` : ''}
        {showStatus ? ` · Status: ${resource.status}` : ''}
      </Meta>
      {resource.description ? <p>{snippet(resource.description)}</p> : null}
      {children}
    </Card>
  );
};

export default ResourceSummary;
