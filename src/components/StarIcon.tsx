export default function StarIcon({ filled, size = 20 }: { filled: boolean; size?: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      strokeWidth="2"
      strokeLinejoin="round"
      aria-hidden="true"
      className={filled ? 'fill-accent stroke-star-stroke' : 'fill-none stroke-ink-subtle'}
    >
      <path d="m12 2.8 2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3-4.6-4.4 6.3-.9z" />
    </svg>
  )
}
