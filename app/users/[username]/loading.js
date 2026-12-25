export default function ProfileLoading() {
  return (
    <div aria-busy="true" className="mx-auto max-w-[1200px] px-5 pt-20">
      <div className="skeleton h-4 w-32" />
      <div className="skeleton mt-5 h-20 w-2/3" />
      <div className="skeleton mt-5 h-8 w-64" />
      <div className="skeleton mt-6 h-16 max-w-2xl" />
      <div className="skeleton mx-auto mt-14 h-12 w-96 max-w-full" />
      <div className="skeleton mx-auto mt-28 h-12 w-72" />
      <div className="mt-14 grid gap-8 md:grid-cols-3">
        {[1, 2, 3].map((i) => <div key={i} className="skeleton h-32" />)}
      </div>
    </div>
  );
}
