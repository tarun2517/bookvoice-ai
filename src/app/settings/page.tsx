import { Bell, Download, Languages, Mic2, Moon } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Card } from "@/components/ui/card";
import { requireUser } from "@/server/services/auth";

export const dynamic = "force-dynamic";

const rows = [
  { icon: Mic2, label: "Default voice", value: "Female calm local" },
  { icon: Languages, label: "Language", value: "English" },
  { icon: Download, label: "Download quality", value: "Standard WAV / MP3-ready" },
  { icon: Moon, label: "Theme", value: "Dark premium" },
  { icon: Bell, label: "Notifications", value: "Email ready" }
];

export default async function SettingsPage() {
  const user = await requireUser();

  return (
    <AppShell>
      <div className="mx-auto max-w-4xl px-5 py-10">
        <p className="text-sm text-cyan">Preferences</p>
        <h1 className="mt-2 text-4xl font-black">Settings</h1>
        <p className="mt-3 text-slate-400">Signed in locally as {user.email}. Swap this service with Clerk or Auth.js before public launch.</p>
        <Card className="mt-8 divide-y divide-white/10 p-0">
          {rows.map((row) => (
            <div key={row.label} className="flex items-center justify-between gap-4 p-5">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/8 text-cyan">
                  <row.icon className="h-4 w-4" />
                </span>
                <span className="font-semibold">{row.label}</span>
              </div>
              <span className="text-sm text-slate-400">{row.value}</span>
            </div>
          ))}
        </Card>
      </div>
    </AppShell>
  );
}
