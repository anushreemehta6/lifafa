import Link from "next/link";
import { ThemeProvider } from "@/components/theme/ThemeProvider";

export default function Home() {
  return (
    <ThemeProvider>
      <main className="grid min-h-dvh place-items-center p-6">
        <div className="max-w-sm bg-bar p-8 text-center shadow-lg">
          <h1 className="display text-5xl">Lifafa</h1>
          <p className="mt-3">The home page arrives with the create flow. For now, see the envelope.</p>
          <Link href="/lab" className="mt-5 inline-block rounded-[3px] bg-button px-6 py-3 font-semibold text-button-ink">
            Open the lab
          </Link>
        </div>
      </main>
    </ThemeProvider>
  );
}
