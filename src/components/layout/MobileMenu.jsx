"use client";
import { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { ROUTES } from "@/config/site";

export default function MobileMenu({ links }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="md:hidden">
      <button onClick={() => setOpen(!open)} aria-label="Menú" className="grid h-10 w-10 place-items-center rounded-lg hover:bg-stone-100">
        {open ? <X size={22} /> : <Menu size={22} />}
      </button>
      {open && (
        <nav className="absolute inset-x-0 top-16 border-b border-stone-200 bg-white p-4 shadow-lg">
          <ul className="space-y-1">
            {[...links, { href: ROUTES.dashboard, label: "Mi panel" }, { href: ROUTES.messages, label: "Mensajes" }].map((l) => (
              <li key={l.href}>
                <Link href={l.href} onClick={() => setOpen(false)} className="block rounded-lg px-3 py-3 font-medium hover:bg-stone-100">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </div>
  );
}
