import { emptyDraft, SubmissionDraft, validateDraft, validateField } from './submissionValidator';

const draft = (overrides: Partial<SubmissionDraft>): SubmissionDraft => ({ ...emptyDraft(), ...overrides });

describe('validateField (mirrors resource.schema.json)', () => {
  it.each([
    ['title', '', 'Title is required.'],
    ['title', 'ab', 'Title must be at least 3 characters.'],
    ['title', 'a'.repeat(201), 'Title must be at most 200 characters.'],
    ['kind', '', 'Kind is required.'],
    ['kind', 'spaceship', 'Kind must be one of: medical, financial, business, event, legal, housing, community.'],
    ['location', 'x'.repeat(201), 'Location must be at most 200 characters.'],
    ['link', 'http://example.org', 'Link must start with https://.'],
    ['link', 'https://', 'Link must be a valid web address.'],
    ['link', `https://example.org/${'a'.repeat(2048)}`, 'Link must be at most 2048 characters.'],
    ['description', 'x'.repeat(5001), 'Description must be at most 5000 characters.'],
  ] as const)('%s = %j fails with %j', (field, value, message) => {
    expect(validateField(field, value)).toBe(message);
  });

  it.each([
    ['title', 'abc'],
    ['title', 'a'.repeat(200)],
    ['kind', 'housing'],
    ['location', ''],
    ['link', ''],
    ['link', 'https://example.org/path?q=1'],
    ['description', 'x'.repeat(5000)],
  ] as const)('%s = %j passes', (field, value) => {
    expect(validateField(field, value)).toBeNull();
  });

  it('trims before checking', () => {
    expect(validateField('title', '   ab   ')).toBe('Title must be at least 3 characters.');
  });
});

describe('validateDraft', () => {
  it('collects every failing field', () => {
    const result = validateDraft(draft({ link: 'ftp://x' }));
    expect(result).toEqual({
      valid: false,
      errors: {
        title: 'Title is required.',
        kind: 'Kind is required.',
        link: 'Link must start with https://.',
      },
    });
  });

  it('returns a trimmed submission without empty optional fields', () => {
    const result = validateDraft(draft({ title: '  Trans Health Clinic ', kind: 'medical', location: ' ', description: ' Free care ' }));
    expect(result).toEqual({
      valid: true,
      submission: { title: 'Trans Health Clinic', kind: 'medical', description: 'Free care' },
    });
  });
});
