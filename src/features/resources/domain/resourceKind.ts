/**
 * The kinds of resource the directory lists. Mirrors the `kind` enum in the
 * hub's aggregates/resource/resource.schema.json.
 */
export const RESOURCE_KINDS = [
  'medical',
  'financial',
  'business',
  'event',
  'legal',
  'housing',
  'community',
] as const;

export type ResourceKind = typeof RESOURCE_KINDS[number];

const KIND_LABELS: Record<ResourceKind, string> = {
  medical: 'Medical',
  financial: 'Financial',
  business: 'Business',
  event: 'Event',
  legal: 'Legal',
  housing: 'Housing',
  community: 'Community',
};

/** Reports whether value is one of RESOURCE_KINDS. */
export const isResourceKind = (value: unknown): value is ResourceKind =>
  typeof value === 'string' && (RESOURCE_KINDS as readonly string[]).includes(value);

/** The human label for a kind. */
export const kindLabel = (kind: ResourceKind): string => KIND_LABELS[kind];
