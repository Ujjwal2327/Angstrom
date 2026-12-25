export default function EditLoading() {
  return (
    <div aria-busy="true" className="mx-auto max-w-[900px] pt-6">
      <div className="skeleton mx-auto h-14 w-80 max-w-full" />
      {[1, 2, 3].map((i) => (
        <div key={i} className="mt-16 space-y-5">
          <div className="skeleton h-9 w-48" />
          <div className="skeleton h-10" />
          <div className="skeleton h-24" />
        </div>
      ))}
    </div>
  );
}
