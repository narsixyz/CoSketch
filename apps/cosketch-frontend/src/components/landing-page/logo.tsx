import React from 'react';
import Link from 'next/link';
import { marker } from '@/data/fonts';
import Mark from './mark';

interface LogoProps {
  light?: boolean;
  size?: 'sm' | 'md';
}

const Logo = ({ light = false, size = 'md' }: LogoProps) => (
  <Link className='flex items-center gap-2.5' href='/' scroll={false}>
    <Mark size={size === 'sm' ? 28 : 34} light={light} />
    <span
      className={`${marker.className} ${size === 'sm' ? 'text-[26px]' : 'text-[30px]'} leading-none tracking-tight`}
      style={{ color: light ? '#fff' : '#17233f' }}
    >
      CoSketch
    </span>
  </Link>
);

export default Logo;
