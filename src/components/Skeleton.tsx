/** Stands in for a dashboard while its numbers load, in the same shape. */
export default function Skeleton() {
  return (
    <div role="status">
      <span className="sr-only">Loading</span>
      <div className="h-52 bg-violet lg:h-68" />
      <div className="wrap grid gap-5 py-6 lg:grid-cols-3" aria-hidden>
        <div className="skeleton h-72 rounded-2xl lg:col-span-2" /><div className="skeleton h-72 rounded-2xl" /><div className="skeleton h-64 rounded-2xl" /><div className="skeleton h-64 rounded-2xl lg:col-span-2" />
      </div>
    </div>
  );
}
