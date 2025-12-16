import Link from 'next/link';

export default function Statistics() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 dark:bg-black py-8 px-4">
      <main className="w-full max-w-3xl rounded-lg bg-white p-8 shadow-lg dark:bg-zinc-900">
        <div className="mb-6">
          <Link
            href="/panel"
            className="inline-flex items-center px-4 py-2 rounded-md border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors text-sm font-medium"
          >
            ← Back to Panel
          </Link>
        </div>
        <h1 className="text-3xl font-semibold text-black dark:text-zinc-50 mb-6">
          Statistics Page
        </h1>
        <p className="text-lg text-zinc-600 dark:text-zinc-400">
          statistics page
        </p>
      </main>
    </div>
  );
}

