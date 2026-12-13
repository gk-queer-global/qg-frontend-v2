import { ComponentType } from 'react';
import AdminQueuePage from './screens/AdminQueuePage';
import ResourceDetailPage from './screens/ResourceDetailPage';
import ResourceListPage from './screens/ResourceListPage';
import { resourcePaths } from './screens/routes';
import SubmitResourcePage from './screens/SubmitResourcePage';

/** One screen and the path it is served at. */
export interface ResourceRouteDefinition {
  path: string;
  component: ComponentType;
}

/**
 * The resource screens, most specific path first so `/resources/new` is not
 * taken for an id. App maps these to <Route exact> inside its <Switch>.
 */
export const RESOURCE_ROUTES: ResourceRouteDefinition[] = [
  { path: resourcePaths.list, component: ResourceListPage },
  { path: resourcePaths.submit, component: SubmitResourcePage },
  { path: resourcePaths.detailPattern, component: ResourceDetailPage },
  { path: resourcePaths.admin, component: AdminQueuePage },
];
