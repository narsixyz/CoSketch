'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation } from '@tanstack/react-query';
import { CreateUserSchema } from '@repo/types';
import toast from 'react-hot-toast';
import { signupUser } from '@/api/auth';
import { Input } from '@/components/forms/input';
import AuthShell from './auth-shell';

const Signup = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ name?: string; email?: string; password?: string }>({});
  const router = useRouter();

  const signup = useMutation({
    mutationFn: signupUser,
    onSuccess: () => {
      toast.success('Account made. Sign in to start.');
      router.push('/signin');
    },
    onError: err => {
      toast.error(err.message);
    },
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const result = CreateUserSchema.safeParse({ name, email, password });
    if (!result.success) {
      const found = result.error.format();
      setErrors({ name: found.name?._errors[0], email: found.email?._errors[0], password: found.password?._errors[0] });
      return;
    }
    setErrors({});
    signup.mutate({ name, email, password });
  };

  return (
    <AuthShell
      title='Make an account.'
      text='Then start a board and send its code to someone.'
      other={{ ask: 'Already have one?', label: 'Sign in', href: '/signin' }}
      drawing='sheet'
    >
      <form className='ui-form' onSubmit={submit} noValidate>
        <Input title='Name' placeholder='What others will see' autoComplete='name' required value={name} error={errors.name} onChange={e => setName(e.target.value)} />
        <Input title='Email' type='email' placeholder='you@example.com' autoComplete='email' required value={email} error={errors.email} onChange={e => setEmail(e.target.value)} />
        <Input
          title='Password'
          type='password'
          autoComplete='new-password'
          required
          hint='At least 8 characters, with a capital, a small letter, a number and a symbol.'
          value={password}
          error={errors.password}
          onChange={e => setPassword(e.target.value)}
        />
        <button className='ui-button' type='submit' disabled={signup.isPending}>
          {signup.isPending ? 'Making your account…' : 'Make my account'}
        </button>
      </form>
    </AuthShell>
  );
};

export default Signup;
