import Link from "next/link";
import { BookOpen, Headphones, LayoutDashboard, Settings, Sparkles } from "lucide-react";
import { ThemeToggle } from "@/components/layout/theme-toggle";

const nav = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/upload", label: "Upload", icon: BookOpen },
  { href: "/settings", label: "Settings", icon: Settings }
];

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 hidden w-72 border-r border-white/10 bg-ink/72 p-6 backdrop-blur-xl lg:block">
        <div className="flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-ink shadow-glow">
              <Headphones className="h-5 w-5" />
            </span>
            <span>
              <span className="block text-lg font-bold">BookVoice AI</span>
              <span className="text-xs text-slate-400">Study by listening</span>
            </span>
          </Link>
          <ThemeToggle />
        </div>
        <nav className="mt-10 space-y-2">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-slate-300 transition hover:bg-white/8 hover:text-white"
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="absolute bottom-6 left-6 right-6 rounded-2xl border border-violet/30 bg-violet/10 p-4">
          <Sparkles className="h-5 w-5 text-cyan" />
          <p className="mt-3 text-sm font-semibold">Free local voice mode</p>
          <p className="mt-1 text-xs leading-5 text-slate-400">Upgrade-ready architecture for premium speech APIs later.</p>
        </div>
      </aside>
      <main className="lg:pl-72">{children}</main>
    </div>
  );
}
