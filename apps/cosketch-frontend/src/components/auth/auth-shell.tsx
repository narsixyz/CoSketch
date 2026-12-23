import type { ReactNode } from 'react';
import Link from 'next/link';
import Drawing from '@/components/landing-page/board/drawing';
import Logo from '@/components/landing-page/logo';
import Scribble from '@/components/ui/scribble';

type Props = {
  title: string;
  text: string;
  /** The way to the other page. */
  other: { ask: string; label: string; href: string };
  drawing: 'house-close' | 'sheet';
  children: ReactNode;
};

/** Sign in and sign up: the form on one side, a drawing on the other. */
const AuthShell = ({ title, text, other, drawing, children }: Props) => (
  <main className='ui-auth'>
    <div className='ui-auth-side'>
      <Logo />
      <div className='ui-auth-form'>
        <h1 className='ui-title'>{title}</h1>
        <p>{text}</p>
        {children}
        <p>
          {other.ask}{' '}
          <Link className='ui-link' href={other.href}>
            {other.label}
            <Scribble />
          </Link>
        </p>
      </div>
    </div>
    <aside data-board-paper={drawing === 'house-close' ? '' : undefined}>
      <Drawing live={drawing === 'house-close'} name={drawing} />
    </aside>
  </main>
);

export default AuthShell;
