import Signin from '@/components/auth/signin';
import getPageMetadata from '@/lib/getPageMetadata';
import React from 'react';

export const metadata = getPageMetadata({
  title: 'Sign in',
  description: 'Sign in to CoSketch and open your boards.',
  path: 'signin',
});

const SignInPage = () => {
  return <Signin />;
};

export default SignInPage;
