export function Section({
  title,
  action,
  empty,
  count,
  children,
}: {
  title: string;
  action?: React.ReactNode;
  empty: string;
  count: number;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-10 first:mt-0">
      <div className="flex items-center gap-3">
        <h2 className="text-2xl md:text-3xl">{title}</h2>
        {action}
      </div>
      {count === 0 ? (
        <p className="mt-3 rounded-xl border-2 border-dashed border-ink/30 p-4 text-sm text-ink-soft">{empty}</p>
      ) : (
        <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{children}</ul>
      )}
    </section>
  );
}
