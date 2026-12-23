/** The hand-drawn line that draws itself under a link on hover. Goes inside a `.ui-link`. */
const Scribble = () => (
  <svg className='ui-scribble' viewBox='0 0 60 20' preserveAspectRatio='none' aria-hidden='true'>
    <path
      pathLength='1'
      d='M0 14C0 14 6 8 9 7c3 0-6 9-3 8 2-1 14-9 16-9s-4 6-3 8c0 1 11-7 14-8 2-1-6 9-3 8 4 0 13-10 14-7 1 3-3 9 1 8 4-2 11-9 12-8s-4 8-1 6c3-1 3-1 4-2'
    />
  </svg>
);

export default Scribble;
