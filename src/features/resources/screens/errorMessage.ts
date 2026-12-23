import { HubApiError } from '../api/hubApiError';

/** A sentence for the person reading the screen; never a stack trace. */
export const errorMessage = (error: unknown): string => {
  if (error instanceof HubApiError) {
    if (error.code === 'network') return 'We could not reach the resource directory. Check your connection and try again.';
    if (error.isUnauthorized) return 'That admin token was not accepted.';
    if (error.isNotFound) return 'That resource was not found.';
    if (error.isConflict) return 'That resource has already been reviewed.';
    if (error.isValidation) return 'Some of the information was not accepted. Check the fields and try again.';
  }
  return 'Something went wrong. Please try again.';
};
