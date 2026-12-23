'use client';

import { useState } from 'react';
import { LogoutDialogBox } from '@/components/dialogbox/logout-dialogbox';
import Logo from '@/components/landing-page/logo';
import Scribble from '@/components/ui/scribble';

const DashboardHeader = () => {
  const [leaving, setLeaving] = useState(false);

  return (
    <header className='ui-frame ui-top'>
      <Logo />
      <button className='ui-link' onClick={() => setLeaving(true)}>
        Sign out
        <Scribble />
      </button>
      <LogoutDialogBox isOpen={leaving} onClose={() => setLeaving(false)} />
    </header>
  );
};

export default DashboardHeader;
