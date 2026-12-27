import type { ReactNode } from 'react';

type PagePlaceholderProps = {
  eyebrow: string;
  title: string;
  description: string;
  icon: ReactNode;
};

export function PagePlaceholder({
  eyebrow,
  title,
  description,
  icon,
}: PagePlaceholderProps) {
  return (
    <section className="mx-auto flex min-h-[min(68vh,680px)] max-w-5xl flex-col justify-center">
      <div className="mb-6 flex size-14 items-center justify-center rounded-2xl border border-indigo-400/20 bg-indigo-400/10 text-indigo-300">
        {icon}
      </div>
      <p className="mb-3 text-xs font-bold tracking-[0.18em] text-indigo-300 uppercase">
        {eyebrow}
      </p>
      <h1 className="font-display max-w-3xl text-4xl font-bold tracking-tight text-slate-50 sm:text-5xl">
        {title}
      </h1>
      <p className="mt-5 max-w-2xl text-base leading-7 text-slate-400 sm:text-lg">
        {description}
      </p>
      <div className="mt-9 inline-flex w-fit items-center gap-2 rounded-full border border-slate-700 bg-surface px-4 py-2 text-sm font-medium text-slate-400 shadow-sm">
        <span className="size-2 rounded-full bg-indigo-400" />
        Frontend foundation is ready for this module
      </div>
    </section>
  );
}
