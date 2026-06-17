import { useEffect } from 'react';
import { Redirect } from 'expo-router';
import { useAuthStore } from '@/store/authStore';
import { useDriverStore } from '@/store/driverStore';
import { supabase } from '@/lib/supabase';
import { Spinner } from '@/components/ui/Spinner';

export default function Index() {
  const { session, isLoading } = useAuthStore();
  const { driver, setDriver } = useDriverStore();

  useEffect(() => {
    if (!session?.user) return;

    supabase
      .from('drivers')
      .select('*')
      .eq('user_id', session.user.id)
      .maybeSingle()
      .then(({ data }) => {
        setDriver(data);
      });
  }, [session, setDriver]);

  if (isLoading) return <Spinner fullScreen label="Loading..." />;

  if (!session) return <Redirect href="/(auth)/login" />;

  if (!driver) return <Redirect href="/onboarding" />;

  if (driver.status === 'pending') return <Redirect href="/(app)/pending" />;

  return <Redirect href="/(app)/campaigns" />;
}
