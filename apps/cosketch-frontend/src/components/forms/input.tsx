'use client';

import { useId, useState, type InputHTMLAttributes, type Ref } from 'react';
import { Eye, EyeOff } from 'lucide-react';

type Props = InputHTMLAttributes<HTMLInputElement> & {
  title: string;
  hint?: string;
  error?: string;
  ref?: Ref<HTMLInputElement>;
};

/** A labelled field. A password gets a button that shows it. */
export const Input = ({ title, hint, error, type = 'text', ...rest }: Props) => {
  const id = useId();
  const [shown, setShown] = useState(false);
  const note = error || hint;

  return (
    <div className='ui-field'>
      <label htmlFor={id}>{title}</label>
      <div>
        <input {...rest} id={id} type={shown ? 'text' : type} aria-invalid={Boolean(error)} aria-describedby={note ? `${id}-note` : undefined} />
        {type === 'password' && (
          <button type='button' aria-label={shown ? 'Hide password' : 'Show password'} onClick={() => setShown(!shown)}>
            {shown ? <EyeOff size={20} /> : <Eye size={20} />}
          </button>
        )}
      </div>
      {note && (
        <p id={`${id}-note`} role={error ? 'alert' : undefined}>
          {note}
        </p>
      )}
    </div>
  );
};
