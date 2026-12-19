import { DEFAULT_USER_ID, USERS } from './constants.js';

export const SESSION_COOKIE_NAME = 'edmo_session_user';

export function getUserById(userId) {
  return USERS.find((user) => user.id === userId) || null;
}

/**
 * Reads the current user from the request cookie.
 * Falls back to DEFAULT_USER_ID only if the caller explicitly passes allowDefault=true
 * (used for initial UI bootstrap on GET /api/auth).
 * API mutation & protected routes pass allowDefault=false so unauthenticated calls get 401.
 */
export function getSessionUser(request, { allowDefault = false } = {}) {
  const cookieHeader = request?.headers?.get?.('cookie') || '';
  const match = cookieHeader
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${SESSION_COOKIE_NAME}=`));

  if (match) {
    const rawValue = decodeURIComponent(match.split('=').slice(1).join('='));
    const user = getUserById(rawValue);
    if (user) return user;
  }

  if (allowDefault) {
    return getUserById(DEFAULT_USER_ID);
  }
  return null;
}

/**
 * Pure role check helper (also directly unit-tested).
 * Returns { allowed: true, status: 200, user } or { allowed: false, status: 401|403, error }.
 */
export function checkMarketingAccess(user) {
  if (!user) {
    return {
      allowed: false,
      status: 401,
      error: 'Please sign in first to access the campaign planner.',
    };
  }
  if (user.role !== 'marketing') {
    return {
      allowed: false,
      status: 403,
      error: 'Admissions advisors do not have access to the campaign planner. Please contact a Marketing team member.',
    };
  }
  return {
    allowed: true,
    status: 200,
    user,
  };
}

/**
 * Guard used at the top of every protected API route handler.
 */
export function requireMarketing(request) {
  const user = getSessionUser(request, { allowDefault: false });
  return checkMarketingAccess(user);
}
