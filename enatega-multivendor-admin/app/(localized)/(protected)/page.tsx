'use client';

// Core
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

// Methods
import { useUserContext } from '@/lib/hooks/useUser';
import { adminEntryRoute } from '@/lib/bouff-data/admin-entry';
import CustomLoader from '@/lib/ui/useable-components/custom-progress-indicator';

export default function RootPage() {
  // Hooks
  const router = useRouter();
  const { user, loading, isSessionVerified } = useUserContext();
  const destination = adminEntryRoute({ loading, isSessionVerified, userType: user?.userType });

  useEffect(() => {
    if (destination) router.replace(destination);
  }, [destination, router]);

  return <CustomLoader />;
}
