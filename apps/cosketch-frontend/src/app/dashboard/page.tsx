import DashboardBody from '@/components/dashboard/dashboard-body';
import DashboardHeader from '@/components/dashboard/header';
import ProtectRoute from '@/components/guards/protectRoute';
import React from 'react';
import getPageMetadata from '@/lib/getPageMetadata';

export const metadata = getPageMetadata({
  title: 'Your boards',
  path: 'dashboard',
});

const DashboardPage = () => {
  return (
    <ProtectRoute>
      <DashboardHeader />
      <DashboardBody />
    </ProtectRoute>
  );
};

export default DashboardPage;
