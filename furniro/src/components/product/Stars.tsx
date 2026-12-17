import { Star } from 'lucide-react';

/** 0–5 star rating with half stars. */
export function Stars({ value, className = 'size-5' }: { value: number; className?: string }) {
  return (
    <span className="flex items-center gap-1.5" role="img" aria-label={`Rated ${value} out of 5`}>
      {[0, 1, 2, 3, 4].map((i) => {
        const fill = Math.max(0, Math.min(1, value - i));
        return (
          <span key={i} className={`relative ${className}`}>
            <Star className="absolute inset-0 size-full text-[#ffc700]/25" fill="currentColor" strokeWidth={0} />
            {fill > 0 && (
              <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
                <Star className={`${className} text-[#ffc700]`} fill="currentColor" strokeWidth={0} />
              </span>
            )}
          </span>
        );
      })}
    </span>
  );
}
