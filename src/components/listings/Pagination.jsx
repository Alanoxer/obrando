import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

// Paginación por ?page=. Conserva el resto de los filtros de la URL.
export default function Pagination({ basePath, params = {}, page, pages }) {
  if (pages <= 1) return null;
  const href = (p) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v && k !== "page") sp.set(k, v);
    if (p > 1) sp.set("page", String(p));
    const qs = sp.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };

  const numbers = [];
  for (let p = Math.max(1, page - 2); p <= Math.min(pages, page + 2); p++) numbers.push(p);

  return (
    <nav aria-label="Paginación" className="mt-8 flex items-center justify-center gap-1">
      {page > 1 && <Link href={href(page - 1)} className="btn-outline px-3" aria-label="Anterior"><ChevronLeft size={16} /></Link>}
      {numbers.map((p) => (
        <Link key={p} href={href(p)} aria-current={p === page ? "page" : undefined}
          className={p === page ? "btn bg-stone-900 px-3.5 text-white" : "btn-outline px-3.5"}>
          {p}
        </Link>
      ))}
      {page < pages && <Link href={href(page + 1)} className="btn-outline px-3" aria-label="Siguiente"><ChevronRight size={16} /></Link>}
    </nav>
  );
}
