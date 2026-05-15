import { AppShell } from "@/components/layout/app-shell";
import { UploadCard } from "@/components/dashboard/upload-card";

export const dynamic = "force-dynamic";

export default function UploadPage() {
  return (
    <AppShell>
      <div className="mx-auto flex min-h-screen max-w-5xl items-center px-5 py-10">
        <div className="w-full">
          <p className="text-sm font-medium text-cyan">Upload flow</p>
          <h1 className="mt-2 text-4xl font-black">Build a chapter audiobook</h1>
          <p className="mb-8 mt-3 max-w-2xl text-slate-400">
            The first version extracts text and headings locally. Scanned PDF OCR can be enabled through the Python worker.
          </p>
          <UploadCard />
        </div>
      </div>
    </AppShell>
  );
}
