// The small form of the loader ring, for buttons and tight spaces.
export default function Spinner({ className = "" }) {
  return <span role="status" aria-label="Loading" className={`loader-ring ${className}`} />;
}
