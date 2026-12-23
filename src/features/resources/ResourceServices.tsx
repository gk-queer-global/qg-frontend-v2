import React, { createContext, FC, useCallback, useContext, useMemo, useState } from 'react';
import { hubBaseUrl } from './api/hubConfig';
import { ResourceApi, ResourceApiClient } from './api/resourceApiClient';
import { AdminTokenStore, SessionAdminTokenStore } from './auth/adminTokenStore';

/** The collaborators the resource screens depend on. */
export interface ResourceServices {
  api: ResourceApi;
  tokenStore: AdminTokenStore;
}

/** Production services: the hub at REACT_APP_HUB_URL and sessionStorage. */
export const createDefaultServices = (): ResourceServices => ({
  api: new ResourceApiClient(hubBaseUrl(), (input, init) => window.fetch(input, init)),
  tokenStore: new SessionAdminTokenStore(),
});

interface AdminSession {
  token: string | null;
  signIn: (token: string) => void;
  signOut: () => void;
}

interface ContextValue {
  services: ResourceServices;
  session: AdminSession;
}

const ResourceServicesContext = createContext<ContextValue | null>(null);

export interface ResourceServicesProviderProps {
  /** Replaces the defaults; tests pass fakes. */
  services?: ResourceServices;
}

/**
 * Provides the API client and the admin session to the resource screens.
 * The admin token is mirrored in React state so every screen re-renders when
 * a moderator signs in or out.
 */
export const ResourceServicesProvider: FC<ResourceServicesProviderProps> = ({ services, children }) => {
  const [resolved] = useState<ResourceServices>(() => services ?? createDefaultServices());
  const [token, setToken] = useState<string | null>(() => resolved.tokenStore.read());

  const signIn = useCallback(
    (value: string) => {
      resolved.tokenStore.write(value);
      setToken(value);
    },
    [resolved]
  );
  const signOut = useCallback(() => {
    resolved.tokenStore.clear();
    setToken(null);
  }, [resolved]);

  const value = useMemo<ContextValue>(
    () => ({ services: resolved, session: { token, signIn, signOut } }),
    [resolved, token, signIn, signOut]
  );
  return <ResourceServicesContext.Provider value={value}>{children}</ResourceServicesContext.Provider>;
};

const useContextValue = (): ContextValue => {
  const value = useContext(ResourceServicesContext);
  if (!value) throw new Error('resource screens must be rendered inside <ResourceServicesProvider>');
  return value;
};

/** The resource API client. */
export const useResourceApi = (): ResourceApi => useContextValue().services.api;

/** The moderator's session: the token (or null) and sign in/out actions. */
export const useAdminSession = (): AdminSession => useContextValue().session;
