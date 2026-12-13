import { ResourceSubmission } from './resource';
import { isResourceKind, RESOURCE_KINDS } from './resourceKind';

/** Form fields of a submission, as typed (all strings). */
export interface SubmissionDraft {
  title: string;
  kind: string;
  location: string;
  link: string;
  description: string;
}

export type SubmissionField = keyof SubmissionDraft;

/** Field name to message, for fields that failed. */
export type FieldErrors = Partial<Record<SubmissionField, string>>;

/** The outcome of validating a draft. */
export type ValidationResult =
  | { valid: true; submission: ResourceSubmission }
  | { valid: false; errors: FieldErrors };

/** A rule checks one trimmed field value and returns a message or null. */
type Rule = (value: string) => string | null;

const required = (label: string): Rule => (value) =>
  value === '' ? `${label} is required.` : null;

const minLength = (label: string, min: number): Rule => (value) =>
  value !== '' && value.length < min ? `${label} must be at least ${min} characters.` : null;

const maxLength = (label: string, max: number): Rule => (value) =>
  value.length > max ? `${label} must be at most ${max} characters.` : null;

const oneOfKinds: Rule = (value) =>
  value !== '' && !isResourceKind(value)
    ? `Kind must be one of: ${RESOURCE_KINDS.join(', ')}.`
    : null;

const httpsUrl: Rule = (value) => {
  if (value === '') return null;
  if (!value.startsWith('https://')) return 'Link must start with https://.';
  try {
    // eslint-disable-next-line no-new
    new URL(value);
    return null;
  } catch {
    return 'Link must be a valid web address.';
  }
};

/**
 * The client-side copy of resource.schema.json: the same required fields,
 * lengths, kinds and https link rule, so members see problems before
 * submitting. The hub still validates every submission.
 */
const RULES: Record<SubmissionField, Rule[]> = {
  title: [required('Title'), minLength('Title', 3), maxLength('Title', 200)],
  kind: [required('Kind'), oneOfKinds],
  location: [maxLength('Location', 200)],
  link: [httpsUrl, maxLength('Link', 2048)],
  description: [maxLength('Description', 5000)],
};

export const SUBMISSION_FIELDS = Object.keys(RULES) as SubmissionField[];

/** An empty draft for a new form. */
export const emptyDraft = (): SubmissionDraft => ({
  title: '',
  kind: '',
  location: '',
  link: '',
  description: '',
});

/** Validates one field of a draft, for checking a field as it loses focus. */
export const validateField = (field: SubmissionField, rawValue: string): string | null => {
  const value = rawValue.trim();
  for (const rule of RULES[field]) {
    const message = rule(value);
    if (message) return message;
  }
  return null;
};

/**
 * Validates a whole draft. On success it returns the submission to send:
 * trimmed, with empty optional fields left out (the schema forbids nothing
 * else, and an empty link would fail its https pattern).
 */
export const validateDraft = (draft: SubmissionDraft): ValidationResult => {
  const errors: FieldErrors = {};
  for (const field of SUBMISSION_FIELDS) {
    const message = validateField(field, draft[field]);
    if (message) errors[field] = message;
  }
  if (Object.keys(errors).length > 0) return { valid: false, errors };

  const submission: ResourceSubmission = {
    title: draft.title.trim(),
    kind: draft.kind.trim() as ResourceSubmission['kind'],
  };
  const optional: Array<'location' | 'link' | 'description'> = ['location', 'link', 'description'];
  for (const field of optional) {
    const value = draft[field].trim();
    if (value !== '') submission[field] = value;
  }
  return { valid: true, submission };
};
