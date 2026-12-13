import { ResourceKind } from './resourceKind';

/** Moderation state of a stored resource. */
export type ResourceStatus = 'pending' | 'approved' | 'rejected';

/** Moderation decisions an admin can take on a pending resource. */
export type ModerationDecision = 'approve' | 'reject';

/** What a member submits. Optional fields are omitted when empty. */
export interface ResourceSubmission {
  title: string;
  kind: ResourceKind;
  location?: string;
  link?: string;
  description?: string;
}

/** A stored resource as the hub returns it. */
export interface Resource extends ResourceSubmission {
  id: string;
  status: ResourceStatus;
  createdAt: string;
  updatedAt: string;
}

/** One page of a resource listing, newest first. */
export interface ResourceListing {
  items: Resource[];
  total: number;
}

/** Filters for listing resources. Empty values mean "any". */
export interface ResourceQuery {
  q?: string;
  kind?: ResourceKind;
  status?: ResourceStatus;
}
