import React, { FC, FormEvent, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { HubApiError } from '../api/hubApiError';
import { Resource } from '../domain/resource';
import { kindLabel, RESOURCE_KINDS } from '../domain/resourceKind';
import {
  emptyDraft,
  FieldErrors,
  SUBMISSION_FIELDS,
  SubmissionDraft,
  SubmissionField,
  validateDraft,
  validateField,
} from '../domain/submissionValidator';
import { useResourceApi } from '../ResourceServices';
import { errorMessage } from './errorMessage';
import { resourcePaths } from './routes';
import { Button, Field, FieldError, Hint, Notice, Page } from './styles.css';

const FIELD_LABELS: Record<SubmissionField, string> = {
  title: 'Title',
  kind: 'Kind',
  location: 'Location',
  link: 'Website link',
  description: 'Description',
};

const fieldId = (field: SubmissionField) => `resource-${field}`;

/** Maps the hub's validation details ("/title") onto form fields. */
export const fieldErrorsFromHub = (error: HubApiError): { fields: FieldErrors; other: string[] } => {
  const fields: FieldErrors = {};
  const other: string[] = [];
  for (const detail of error.details) {
    const name = detail.path.replace(/^\//, '') as SubmissionField;
    if ((SUBMISSION_FIELDS as string[]).includes(name) && !fields[name]) {
      fields[name] = `${FIELD_LABELS[name]}: ${detail.message}`;
    } else {
      other.push(detail.message);
    }
  }
  return { fields, other };
};

/**
 * The form members use to suggest a resource. Fields are checked against the
 * schema's rules as they lose focus and again on submit; an error summary
 * with links to each field takes focus when the form has problems.
 */
const SubmitResourcePage: FC = () => {
  const api = useResourceApi();
  const [draft, setDraft] = useState<SubmissionDraft>(emptyDraft);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formProblems, setFormProblems] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [summaryVisible, setSummaryVisible] = useState(false);
  const [created, setCreated] = useState<Resource | null>(null);
  const summaryRef = useRef<HTMLDivElement>(null);

  const update = (field: SubmissionField, value: string) => setDraft((current) => ({ ...current, [field]: value }));

  const checkField = (field: SubmissionField, value: string) => {
    const message = validateField(field, value);
    setErrors((current) => {
      const next = { ...current };
      if (message) next[field] = message;
      else delete next[field];
      return next;
    });
  };

  const showProblems = (fields: FieldErrors, other: string[]) => {
    setErrors(fields);
    setFormProblems(other);
    setSummaryVisible(true);
    window.setTimeout(() => summaryRef.current?.focus(), 0);
  };

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const result = validateDraft(draft);
    if (!result.valid) {
      showProblems(result.errors, []);
      return;
    }
    setSubmitting(true);
    try {
      setCreated(await api.submit(result.submission));
    } catch (error) {
      if (error instanceof HubApiError && error.isValidation) {
        const mapped = fieldErrorsFromHub(error);
        showProblems(mapped.fields, mapped.other.length > 0 ? mapped.other : []);
      } else {
        showProblems({}, [errorMessage(error)]);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (created) {
    return (
      <Page>
        <h1>Thank you for your submission</h1>
        <Notice tone="success" role="status">
          “{created.title}” was received and is waiting for a moderator to review it. It will appear in the
          directory once approved.
        </Notice>
        <p>
          <Link to={resourcePaths.list}>Back to all resources</Link>
        </p>
        <Button type="button" variant="secondary" onClick={() => { setCreated(null); setDraft(emptyDraft()); setErrors({}); setFormProblems([]); setSummaryVisible(false); }}>
          Submit another resource
        </Button>
      </Page>
    );
  }

  const fieldErrorList = SUBMISSION_FIELDS.filter((field) => errors[field]);
  // The summary appears after a submit attempt (GOV.UK error summary
  // pattern); errors found as fields lose focus show beside the field only.
  const hasProblems = summaryVisible && (fieldErrorList.length > 0 || formProblems.length > 0);
  const describedBy = (field: SubmissionField, hintId?: string) =>
    [hintId, errors[field] ? `${fieldId(field)}-error` : undefined].filter(Boolean).join(' ') || undefined;

  const errorText = (field: SubmissionField) =>
    errors[field] ? <FieldError id={`${fieldId(field)}-error`}>{errors[field]}</FieldError> : null;

  return (
    <Page>
      <h1>Submit a resource</h1>
      <p>Moderators review every submission before it appears in the directory. Fields marked required must be filled in.</p>

      {hasProblems ? (
        <Notice tone="error" role="alert" tabIndex={-1} ref={summaryRef} aria-labelledby="submission-problems-heading">
          <h2 id="submission-problems-heading">There is a problem with your submission</h2>
          <ul>
            {fieldErrorList.map((field) => (
              <li key={field}>
                <a href={`#${fieldId(field)}`}>{errors[field]}</a>
              </li>
            ))}
            {formProblems.map((problem) => (
              <li key={problem}>{problem}</li>
            ))}
          </ul>
        </Notice>
      ) : null}

      <form noValidate onSubmit={onSubmit} aria-label="Submit a resource">
        <Field>
          <label htmlFor={fieldId('title')}>Title (required)</label>
          <Hint id={`${fieldId('title')}-hint`}>3 to 200 characters.</Hint>
          {errorText('title')}
          <input
            id={fieldId('title')}
            name="title"
            required
            aria-required="true"
            aria-invalid={errors.title ? 'true' : 'false'}
            aria-describedby={describedBy('title', `${fieldId('title')}-hint`)}
            value={draft.title}
            onChange={(event) => update('title', event.target.value)}
            onBlur={(event) => checkField('title', event.target.value)}
          />
        </Field>

        <Field>
          <label htmlFor={fieldId('kind')}>Kind (required)</label>
          {errorText('kind')}
          <select
            id={fieldId('kind')}
            name="kind"
            required
            aria-required="true"
            aria-invalid={errors.kind ? 'true' : 'false'}
            aria-describedby={describedBy('kind')}
            value={draft.kind}
            onChange={(event) => update('kind', event.target.value)}
            onBlur={(event) => checkField('kind', event.target.value)}
          >
            <option value="">Choose a kind</option>
            {RESOURCE_KINDS.map((value) => (
              <option key={value} value={value}>
                {kindLabel(value)}
              </option>
            ))}
          </select>
        </Field>

        <Field>
          <label htmlFor={fieldId('location')}>Location</label>
          <Hint id={`${fieldId('location')}-hint`}>City, region or “Online”. Up to 200 characters.</Hint>
          {errorText('location')}
          <input
            id={fieldId('location')}
            name="location"
            aria-invalid={errors.location ? 'true' : 'false'}
            aria-describedby={describedBy('location', `${fieldId('location')}-hint`)}
            value={draft.location}
            onChange={(event) => update('location', event.target.value)}
            onBlur={(event) => checkField('location', event.target.value)}
          />
        </Field>

        <Field>
          <label htmlFor={fieldId('link')}>Website link</label>
          <Hint id={`${fieldId('link')}-hint`}>Must start with https://</Hint>
          {errorText('link')}
          <input
            id={fieldId('link')}
            name="link"
            type="url"
            inputMode="url"
            autoComplete="url"
            aria-invalid={errors.link ? 'true' : 'false'}
            aria-describedby={describedBy('link', `${fieldId('link')}-hint`)}
            value={draft.link}
            onChange={(event) => update('link', event.target.value)}
            onBlur={(event) => checkField('link', event.target.value)}
          />
        </Field>

        <Field>
          <label htmlFor={fieldId('description')}>Description</label>
          <Hint id={`${fieldId('description')}-hint`}>What it offers and who it is for. Up to 5000 characters.</Hint>
          {errorText('description')}
          <textarea
            id={fieldId('description')}
            name="description"
            aria-invalid={errors.description ? 'true' : 'false'}
            aria-describedby={describedBy('description', `${fieldId('description')}-hint`)}
            value={draft.description}
            onChange={(event) => update('description', event.target.value)}
            onBlur={(event) => checkField('description', event.target.value)}
          />
        </Field>

        <Button type="submit" disabled={submitting}>
          {submitting ? 'Submitting…' : 'Submit resource'}
        </Button>
      </form>
    </Page>
  );
};

export default SubmitResourcePage;
