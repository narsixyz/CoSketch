import Signup from '@/components/auth/signup';
import getPageMetadata from '@/lib/getPageMetadata';
import React from 'react';

export const metadata = getPageMetadata({
  title: 'Sign up',
  description: 'Make a CoSketch account, start a board and draw on it with other people.',
  path: 'signup',
});

const SignUpPage = () => {
  return <Signup />;
};

export default SignUpPage;
