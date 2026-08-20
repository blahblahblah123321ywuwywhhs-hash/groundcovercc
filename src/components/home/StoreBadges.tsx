/** Decorative store badges — link targets can be added when apps ship. */

export function AppStoreBadge({ className = "" }: { className?: string }) {
  return (
    <div
      className={`inline-flex h-10 items-center gap-2 rounded-lg border border-black/10 bg-black px-3 text-white shadow-sm ${className}`}
      aria-label="Download on the App Store"
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current" aria-hidden>
        <path d="M16.365 1.43c0 1.14-.417 2.087-1.25 2.84-.893.812-1.934 1.218-3.123 1.17-.05-1.1.404-2.08 1.36-2.94.956-.86 2.07-1.32 3.013-1.07zm1.19 3.05c-1.67-.1-3.09.95-3.89.95-.8 0-2.03-.93-3.34-.9-1.72.03-3.3 1-4.18 2.54-1.78 3.08-.46 7.64 1.28 10.14.85 1.23 1.86 2.61 3.19 2.56 1.28-.05 1.76-.83 3.3-.83 1.54 0 1.97.83 3.31.8 1.37-.03 2.24-1.24 3.08-2.48.97-1.41 1.37-2.78 1.39-2.85-.03-.01-2.67-1.02-2.7-4.06-.03-2.54 2.08-3.76 2.17-3.82-1.18-1.73-3.02-1.96-3.66-2-.86-.05-1.87.51-2.35.51z" />
      </svg>
      <div className="leading-none">
        <p className="text-[8px]">Download on the</p>
        <p className="text-sm font-semibold">App Store</p>
      </div>
    </div>
  );
}

export function GooglePlayBadge({ className = "" }: { className?: string }) {
  return (
    <div
      className={`inline-flex h-10 items-center gap-2 rounded-lg border border-black/10 bg-black px-3 text-white shadow-sm ${className}`}
      aria-label="Get it on Google Play"
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
        <path fill="#EA4335" d="M3 20.5V3.5C3 2.91 3.34 2.39 3.84 2.08L13.69 12 3.84 21.92C3.34 21.61 3 21.09 3 20.5z" />
        <path fill="#FBBC04" d="M16.81 15.12 6.05 21.34l7.64-7.64z" />
        <path fill="#4285F4" d="M20.16 10.81c.48.28.76.8.76 1.38s-.28 1.1-.76 1.38l-3.35 1.94-4.1-4.1 4.1-4.1z" />
        <path fill="#34A853" d="M6.05 2.66l10.76 6.22-3.35 1.94z" />
      </svg>
      <div className="leading-none">
        <p className="text-[8px] uppercase tracking-wide">Get it on</p>
        <p className="text-sm font-semibold">Google Play</p>
      </div>
    </div>
  );
}
