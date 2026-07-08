import { auth } from "@/auth";
import SignInButton from "./components/SignInButton";
import Dashboard from "./components/Dashboard";

export default async function Home() {
  const session = await auth();

  return (
    <div className="min-h-screen bg-gray-950">
      {/* Header */}
      <header className="border-b border-gray-800 bg-gray-900/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-lg bg-blue-600 flex items-center justify-center">
              <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <span className="font-semibold text-gray-100 text-sm">Bulk GSC Indexing Checker</span>
          </div>
          <SignInButton />
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {!session ? (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="w-16 h-16 rounded-2xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center mb-6">
              <svg className="w-8 h-8 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <h1 className="text-2xl font-bold text-gray-100 mb-2">Bulk GSC Indexing Checker</h1>
            <p className="text-gray-400 max-w-md mb-8 text-sm leading-relaxed">
              Check the indexing status of multiple URLs via Google Search Console, and request
              indexing for any URLs that aren&apos;t indexed yet.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 text-sm text-gray-500 mb-8">
              <div className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                Bulk URL indexing status check
              </div>
              <div className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                One-click indexing requests
              </div>
              <div className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-purple-500" />
                Full GSC inspection details
              </div>
            </div>
            <SignInButton />
            <p className="mt-4 text-xs text-gray-600">
              Requires a verified Google Search Console property
            </p>
          </div>
        ) : (
          <Dashboard />
        )}
      </main>
    </div>
  );
}
