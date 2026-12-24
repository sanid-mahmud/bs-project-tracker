/** A person's picture; the route sends their initial when they have not uploaded one. */
export function Avatar({ userId, className = "h-9 w-9", title }: { userId: string; className?: string; title?: string }) {
  return <img src={`/avatar/${userId}`} alt="" title={title} className={`shrink-0 rounded-full object-cover ${className}`} />;
}
