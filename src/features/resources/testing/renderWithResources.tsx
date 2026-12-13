import React, { ReactElement } from 'react';
import { render, RenderResult } from '@testing-library/react';
import { MemoryRouter, Route, Switch, useLocation } from 'react-router-dom';
import { ResourceApiClient } from '../api/resourceApiClient';
import { AdminTokenStore, MemoryAdminTokenStore } from '../auth/adminTokenStore';
import { RESOURCE_ROUTES } from '../ResourceRoutes';
import { ResourceServicesProvider } from '../ResourceServices';
import { FakeHub, HUB_URL } from './fakeHub';

export interface RenderOptions {
  path: string;
  hub?: FakeHub;
  tokenStore?: AdminTokenStore;
}

/** The router location as last rendered. */
export interface CurrentLocation {
  pathname: string;
  search: string;
}

export interface RenderedResources extends RenderResult {
  hub: FakeHub;
  location: CurrentLocation;
  tokenStore: AdminTokenStore;
}

const LocationProbe = ({ into }: { into: CurrentLocation }) => {
  const location = useLocation();
  into.pathname = location.pathname;
  into.search = location.search;
  return null;
};

/**
 * Renders the resource routes at path, wired to a FakeHub through the real
 * ResourceApiClient, so screen tests cover the client too.
 */
export const renderWithResources = ({
  path,
  hub = new FakeHub(),
  tokenStore = new MemoryAdminTokenStore(),
}: RenderOptions): RenderedResources => {
  const location: CurrentLocation = { pathname: '', search: '' };
  const services = { api: new ResourceApiClient(HUB_URL, hub.fetch), tokenStore };
  const ui: ReactElement = (
    <MemoryRouter initialEntries={[path]}>
      <LocationProbe into={location} />
      <ResourceServicesProvider services={services}>
        <main>
          <Switch>
            {RESOURCE_ROUTES.map(({ path: routePath, component }) => (
              <Route key={routePath} path={routePath} exact component={component} />
            ))}
          </Switch>
        </main>
      </ResourceServicesProvider>
    </MemoryRouter>
  );
  return { ...render(ui), hub, location, tokenStore };
};
