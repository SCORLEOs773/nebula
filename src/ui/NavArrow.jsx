// A direction arrow with a clear head and tail. Points up; rotate the parent to aim it.
export default function NavArrow({ size = 15 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      style={{ verticalAlign: "middle" }}
    >
      <path d="M12 1 L21 12 H15 V23 H9 V12 H3 Z" fill="currentColor" />
    </svg>
  );
}
