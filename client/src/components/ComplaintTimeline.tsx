import { Clock, ShieldCheck, User, Wrench } from 'lucide-react';
import type { ComplaintUpdate } from '../types';

export function ComplaintTimeline({
  updates,
}: {
  updates: ComplaintUpdate[];
}) {
  if (!updates || updates.length === 0) {
    return (
      <p className="text-xs text-slate-500">No activity updates recorded yet.</p>
    );
  }

  const iconForRole = (role: string) => {
    if (role === 'admin') return <ShieldCheck className="h-3.5 w-3.5 text-sky-600" />;
    if (role === 'staff') return <Wrench className="h-3.5 w-3.5 text-orange-600" />;
    return <User className="h-3.5 w-3.5 text-[#0F294A]" />;
  };

  return (
    <ol className="relative border-l border-slate-200 ml-3 space-y-5">
      {updates.map((u) => (
        <li key={u.id} className="ml-6 relative">
          <span className="absolute -left-9 top-0.5 h-6 w-6 rounded-full bg-white border border-slate-200 shadow-xs flex items-center justify-center">
            {iconForRole(u.actorRole)}
          </span>
          <div className="bg-slate-50/80 rounded-xl p-3.5 border border-slate-200/70">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-[#0F294A]">
                  {u.actorName}
                </span>
                <span className="text-[10px] uppercase tracking-wider font-semibold px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-600">
                  {u.actorRole}
                </span>
                {u.newStatus && (
                  <span className="text-[11px] font-semibold text-sky-700">
                    → {u.newStatus}
                  </span>
                )}
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                <Clock className="h-3 w-3" />
                {new Date(u.createdAt).toLocaleString()}
              </span>
            </div>
            <p className="text-xs text-slate-700 mt-1.5 leading-relaxed">
              {u.comment}
            </p>
            {u.images.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2.5">
                {u.images.map((src) => (
                  <a
                    key={src}
                    href={src}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block h-14 w-14 rounded-lg overflow-hidden border border-slate-200"
                  >
                    <img
                      src={src}
                      alt="Update attachment"
                      className="h-full w-full object-cover"
                    />
                  </a>
                ))}
              </div>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
