export function Logo({
  variant = 'dark',
  size = 'md',
}: {
  variant?: 'dark' | 'light';
  size?: 'sm' | 'md' | 'lg';
}) {
  const dim = size === 'sm' ? 32 : size === 'lg' ? 44 : 36;
  const textColor = variant === 'light' ? 'text-white' : 'text-[#0F294A]';
  const subColor =
    variant === 'light' ? 'text-sky-300' : 'text-sky-600';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={dim}
        height={dim}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient
            id="ccShieldGrad"
            x1="4"
            y1="4"
            x2="36"
            y2="36"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="#0F294A" />
            <stop offset="1" stopColor="#0EA5E9" />
          </linearGradient>
        </defs>
        <rect width="40" height="40" rx="11" fill="url(#ccShieldGrad)" />
        <path
          d="M20 8L10 13.5V19.5C10 25.8 14.3 31.6 20 33C25.7 31.6 30 25.8 30 19.5V13.5L20 8Z"
          fill="white"
          fillOpacity="0.16"
          stroke="white"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path
          d="M15.5 20.5L18.5 23.5L25 16.5"
          stroke="#38BDF8"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <div className="leading-tight">
        <span
          className={`font-display font-bold tracking-tight ${
            size === 'lg' ? 'text-xl' : 'text-lg'
          } ${textColor}`}
        >
          Campus<span className={subColor}>Care</span>
        </span>
      </div>
    </div>
  );
}

export function LoadingSpinner({ label = 'Loading...' }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 gap-3 text-slate-500">
      <div className="h-9 w-9 rounded-full border-3 border-slate-200 border-t-[#0EA5E9] animate-spin" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
}
