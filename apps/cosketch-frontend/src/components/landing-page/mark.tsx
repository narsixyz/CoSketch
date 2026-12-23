/**
 * The CoSketch mark: a pencil finishing the C. `light` is for violet grounds.
 * public/favicons/favicon.svg is the same drawing.
 */
const Mark = ({ size = 32, light = false }: { size?: number; light?: boolean }) => (
  <svg width={size} height={size} viewBox='0 0 64 64' fill='none' aria-hidden='true'>
    <rect width='64' height='64' rx='17' fill={light ? '#fff' : '#a8a5ff'} />
    <path d='M37.5 20.5A16 16.5 0 1 0 38 46' stroke='#17233f' strokeWidth='8.5' strokeLinecap='round' />
    <g transform='translate(37.5 46.5) rotate(-56)'>
      <path d='M0 0 11-6V6Z' fill='#ffe3bd' />
      <path d='M0 0 5-2.73V2.73Z' fill='#17233f' />
      <path d='M11-6H26V6H11Z' fill='#ffd55c' />
      <path d='M11 1.5H26V6H11Z' fill='#eeb32f' />
      <path d='M26-6h2.5a3.5 3.5 0 0 1 3.5 3.5v5a3.5 3.5 0 0 1-3.5 3.5H26Z' fill='#ff8a6c' />
    </g>
  </svg>
);

export default Mark;
