export default function Loader({ className = "" }) {
  return (
    <div role="status" aria-label="Loading" className={`flex h-full min-h-40 items-center justify-center ${className}`}>
      <span className="loader-mark" />
    </div>
  );
}
