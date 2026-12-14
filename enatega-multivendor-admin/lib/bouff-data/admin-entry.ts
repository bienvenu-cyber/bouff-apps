import { DEFAULT_ROUTES } from '../utils/constants/routes';

// Only a verified session may choose a role-specific landing page.
export function adminEntryRoute({
  loading,
  isSessionVerified,
  userType,
}: {
  loading: boolean;
  isSessionVerified: boolean;
  userType?: string;
}): string | null {
  if (loading) return null;
  if (!isSessionVerified) return '/authentication/login';
  switch (userType) {
    case 'ADMIN':
    case 'STAFF':
    case 'VENDOR':
    case 'RESTAURANT':
      return DEFAULT_ROUTES[userType];
    default:
      return '/authentication/login';
  }
}