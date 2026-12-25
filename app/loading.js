export default function Loading() {
  return (
    <div role="status" aria-label="Loading" className="flex min-h-[calc(100dvh-9rem)] items-center justify-center">
      <span className="loader-mark" />
    </div>
  );
}
