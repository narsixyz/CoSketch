'use client';

import { useCallback, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import toast from 'react-hot-toast';
import useDismiss from '@/hooks/useDismiss';

const ShareButton = ({ roomId }: { roomId: string }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useDismiss(ref, isOpen, useCallback(() => setIsOpen(false), []));

  const invite = () =>
    `Join my board on CoSketch.\n\nSign in at ${window.location.origin}/dashboard, choose "Join with a code" and paste this room code:\n${roomId}`;

  const copy = async (text: string, done: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(done);
      return true;
    } catch {
      toast.error('That could not be copied');
      return false;
    }
  };

  const copyCode = async () => {
    if (!(await copy(roomId, 'Room code copied'))) return;
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const send = async () => {
    // Phones have a share sheet. Everywhere else the invite is copied.
    if (typeof navigator.share === 'function') await navigator.share({ title: 'Join my board on CoSketch', text: invite() }).catch(() => {});
    else await copy(invite(), 'Invite copied');
    setIsOpen(false);
  };

  return (
    <div className='relative' ref={ref}>
      <button className='ui-button' data-small='' aria-expanded={isOpen} onClick={() => setIsOpen(open => !open)}>
        Share
      </button>

      {isOpen && (
        <div className='canvas-panel canvas-share'>
          <p>Anyone with this code can join the board and draw on it.</p>
          <div>
            <code>{roomId}</code>
            <button className='canvas-btn' aria-label='Copy room code' onClick={copyCode}>
              {copied ? <Check size={18} /> : <Copy size={18} />}
            </button>
          </div>
          <button className='ui-button' data-small='' onClick={send}>
            Send an invite
          </button>
        </div>
      )}
    </div>
  );
};

export default ShareButton;
