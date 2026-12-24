import Link from "next/link";

/** A project's name in its colour. With projectKey, a click opens the project's page. */
export function ProjectTag({ name, color, projectKey }: { name: string; color: string; projectKey?: string }) {
  const className = `inline-block rounded-md border px-2 py-0.5 font-semibold whitespace-nowrap ${color}`;
  if (!projectKey) return <span className={className}>{name}</span>;
  return <Link href={`/project?name=${encodeURIComponent(projectKey)}`} className={`${className} transition hover:shadow-sm hover:underline`}>{name}</Link>;
}
