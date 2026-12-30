export function Mark({ size = 24 }) {
  return (
    <svg width={size * 0.74} height={size} viewBox="208 155 297 402" aria-hidden="true">
      <path fill="#ee4137" fillRule="evenodd" d="M208 304a148 148 0 1 1 101 140v112c-60 0-101-40-101-86zM356 242a62 62 0 1 0 0 124 62 62 0 0 0 0-124z" />
    </svg>
  );
}

export default function Logo({ size = 22 }) {
  return <span className="logo"><Mark size={size} />Pariksha AI</span>;
}
