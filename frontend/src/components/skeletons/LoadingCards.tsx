import { Skeleton } from '@/components/ui/skeleton';

export default function LoadingCards({
  label,
  className = 'space-y-3',
  count = 3,
  image = false,
}: {
  label: string;
  className?: string;
  count?: number;
  image?: boolean;
}) {
  return (
    <div role="status" aria-label={label}>
      <span className="sr-only">{label}</span>
      <div className={className} aria-hidden="true">
        {Array.from({ length: count }, (_, index) => (
          <div key={index} className="overflow-hidden rounded-xl border bg-white shadow-sm">
            {image && <Skeleton className="h-32 w-full rounded-none" />}
            <div className="space-y-3 p-4">
              <Skeleton className="h-5 w-2/3" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
