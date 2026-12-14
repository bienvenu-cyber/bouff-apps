'use client';
// Core
import { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import CustomLoader from '@/lib/ui/useable-components/custom-progress-indicator';

// Hooks
import { useUserContext } from '@/lib/hooks/useUser';

// Constants and Utils
import { ROUTES } from '@/lib/utils/constants';
import { getAccessToken } from '@/lib/utils/methods/auth';
import { adminEntryRoute } from '@/lib/bouff-data/admin-entry';

const SUPER_ADMIN_GUARD = <T extends object>(
  Component: React.ComponentType<T>
) => {
  const WrappedComponent = (props: T) => {
    const pathname = usePathname();
    const router = useRouter();
    const { user, loading, isSessionVerified } = useUserContext();

    const hasSessionToken = !!getAccessToken();
    const findRouteName = ROUTES.find((v) => v.route === pathname);
    const staffAllowed =
      user?.userType !== 'STAFF' ||
      !findRouteName ||
      !Array.isArray(user.permissions) ||
      user.permissions.includes(findRouteName.text);
    const isAllowed =
      isSessionVerified &&
      !!user &&
      user.userType !== 'RESTAURANT' &&
      user.userType !== 'VENDOR' &&
      staffAllowed;

    useEffect(() => {
      if (!loading && !hasSessionToken) {
        router.replace('/authentication/login');
        return;
      }
      if (!loading && hasSessionToken && !isSessionVerified) {
        router.replace('/authentication/login');
        return;
      }
      if (!loading && isSessionVerified && !isAllowed) {
        // /home is also a bookmarked entry point for restaurant managers.
        // Other super-admin pages remain forbidden to them.
        if (pathname === '/home' && (user?.userType === 'RESTAURANT' || user?.userType === 'VENDOR')) {
          const destination = adminEntryRoute({ loading, isSessionVerified, userType: user.userType });
          if (destination) router.replace(destination);
        } else {
          router.replace('/forbidden');
        }
      }
    }, [hasSessionToken, isAllowed, isSessionVerified, loading, pathname, router, user?.userType]);

    if (loading) {
      return <CustomLoader />;
    }

    if (!isAllowed) {
      return null;
    }

    return <Component {...props} />;
  };

  return WrappedComponent;
};

export default SUPER_ADMIN_GUARD;
