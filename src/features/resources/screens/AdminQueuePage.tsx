import React, { FC, FormEvent, useCallback, useEffect, useState } from 'react';
import { HubApiError } from '../api/hubApiError';
import { ModerationDecision, Resource, ResourceStatus } from '../domain/resource';
import { useAdminSession, useResourceApi } from '../ResourceServices';
import { loadKey, useAsync } from '../useAsync';
import { errorMessage } from './errorMessage';
import ResourceSummary from './ResourceSummary';
import { ActionRow, Button, Field, FieldError, Hint, Notice, Page, ResultList, Toolbar, VisuallyHidden } from './styles.css';

const REVIEWABLE_STATUSES: ResourceStatus[] = ['pending', 'rejected'];

const DECISION_PAST_TENSE: Record<ModerationDecision, string> = {
  approve: 'Approved',
  reject: 'Rejected',
};

interface SignInFormProps {
  problem: string | null;
  onSignIn: (token: string) => void;
}

/** Asks for the admin token. It is kept in this browser tab only. */
const SignInForm: FC<SignInFormProps> = ({ problem, onSignIn }) => {
  const [value, setValue] = useState('');
  const [missing, setMissing] = useState(false);
  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (value.trim() === '') {
      setMissing(true);
      return;
    }
    onSignIn(value.trim());
  };
  const message = missing ? 'Enter the admin token.' : problem;
  return (
    <form onSubmit={onSubmit} noValidate aria-label="Moderator sign in">
      <Field>
        <label htmlFor="admin-token">Admin token</label>
        <Hint id="admin-token-hint">Kept only in this browser tab until you sign out or close it.</Hint>
        {message ? (
          <FieldError id="admin-token-error" role="alert">
            {message}
          </FieldError>
        ) : null}
        <input
          id="admin-token"
          name="adminToken"
          type="password"
          autoComplete="off"
          aria-invalid={message ? 'true' : 'false'}
          aria-describedby={message ? 'admin-token-hint admin-token-error' : 'admin-token-hint'}
          value={value}
          onChange={(event) => setValue(event.target.value)}
        />
      </Field>
      <Button type="submit">Sign in</Button>
    </form>
  );
};

interface ModerationQueueProps {
  token: string;
  onUnauthorized: () => void;
  onSignOut: () => void;
}

/**
 * The signed-in view: pending (or rejected) submissions with Approve and
 * Reject actions. A 401 from the hub calls onUnauthorized.
 */
const ModerationQueue: FC<ModerationQueueProps> = ({ token, onUnauthorized, onSignOut }) => {
  const api = useResourceApi();
  const [status, setStatus] = useState<ResourceStatus>('pending');
  const [announcement, setAnnouncement] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const { state, reload, setState } = useAsync(() => api.list({ status }, token), loadKey(token, status));

  useEffect(() => {
    if (state.status === 'error' && state.error instanceof HubApiError && state.error.isUnauthorized) onUnauthorized();
  }, [state, onUnauthorized]);

  const decide = async (resource: Resource, decision: ModerationDecision) => {
    setBusyId(resource.id);
    setActionError(null);
    try {
      await api.decide(resource.id, decision, token);
      setAnnouncement(`${DECISION_PAST_TENSE[decision]} “${resource.title}”.`);
      setState((current) =>
        current.status === 'success'
          ? {
              status: 'success',
              data: {
                items: current.data.items.filter((item) => item.id !== resource.id),
                total: Math.max(0, current.data.total - 1),
              },
            }
          : current
      );
      setBusyId(null);
    } catch (error) {
      setBusyId(null);
      if (error instanceof HubApiError && error.isUnauthorized) {
        onUnauthorized();
        return;
      }
      setActionError(errorMessage(error));
      if (error instanceof HubApiError && (error.isConflict || error.isNotFound)) reload();
    }
  };

  return (
    <>
      <Toolbar>
        <Field>
          <label htmlFor="queue-status">Show</label>
          <select
            id="queue-status"
            value={status}
            onChange={(event) => setStatus(event.target.value as ResourceStatus)}
          >
            {REVIEWABLE_STATUSES.map((value) => (
              <option key={value} value={value}>
                {value === 'pending' ? 'Pending review' : 'Rejected'}
              </option>
            ))}
          </select>
        </Field>
        <Field>
          <Button type="button" variant="secondary" onClick={onSignOut}>
            Sign out
          </Button>
        </Field>
      </Toolbar>

      <div role="status" aria-live="polite">
        {announcement}
        {state.status === 'loading' ? ' Loading…' : null}
      </div>
      {actionError ? (
        <Notice tone="error" role="alert">
          {actionError}
        </Notice>
      ) : null}
      {state.status === 'error' && !(state.error instanceof HubApiError && state.error.isUnauthorized) ? (
        <Notice tone="error" role="alert">
          {errorMessage(state.error)}
        </Notice>
      ) : null}

      {state.status === 'success' && state.data.items.length === 0 ? (
        <p>{status === 'pending' ? 'Nothing is waiting for review.' : 'No rejected resources.'}</p>
      ) : null}

      {state.status === 'success' && state.data.items.length > 0 ? (
        <ResultList aria-label={status === 'pending' ? 'Pending resources' : 'Rejected resources'}>
          {state.data.items.map((item) => (
            <li key={item.id}>
              <ResourceSummary resource={item} showStatus>
                {item.status === 'pending' ? (
                  <ActionRow>
                    <Button type="button" disabled={busyId === item.id} onClick={() => decide(item, 'approve')}>
                      Approve<VisuallyHidden> {item.title}</VisuallyHidden>
                    </Button>
                    <Button
                      type="button"
                      variant="danger"
                      disabled={busyId === item.id}
                      onClick={() => decide(item, 'reject')}
                    >
                      Reject<VisuallyHidden> {item.title}</VisuallyHidden>
                    </Button>
                  </ActionRow>
                ) : null}
              </ResourceSummary>
            </li>
          ))}
        </ResultList>
      ) : null}
    </>
  );
};

/**
 * The moderation screen: a sign-in form until a token is entered, then the
 * queue. A token the hub refuses signs the moderator out with a message.
 */
const AdminQueuePage: FC = () => {
  const { token, signIn, signOut } = useAdminSession();
  const [signInProblem, setSignInProblem] = useState<string | null>(null);

  const onUnauthorized = useCallback(() => {
    signOut();
    setSignInProblem('That admin token was not accepted.');
  }, [signOut]);

  return (
    <Page>
      <h1>Moderation queue</h1>
      {token ? (
        <ModerationQueue token={token} onUnauthorized={onUnauthorized} onSignOut={signOut} />
      ) : (
        <SignInForm
          problem={signInProblem}
          onSignIn={(value) => {
            setSignInProblem(null);
            signIn(value);
          }}
        />
      )}
    </Page>
  );
};

export default AdminQueuePage;
