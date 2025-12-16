'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

interface InvitationCode {
  id: number;
  invitation_code: string;
  used: number;
}

export default function InvitationCodes() {
  const [codes, setCodes] = useState<InvitationCode[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);
  const router = useRouter();

  const fetchCodes = async () => {
    try {
      const token = localStorage.getItem('token');
      
      if (!token) {
        router.push('/');
        return;
      }

      setLoading(true);
      const response = await fetch('/api/invitation_codes', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.status === 401) {
        localStorage.removeItem('token');
        router.push('/');
        return;
      }

      if (response.ok) {
        const data = await response.json();
        setCodes(data);
        setError('');
      } else {
        const data = await response.json();
        setError(data.msg || 'Failed to fetch invitation codes');
      }
    } catch (err) {
      setError('Connection error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCodes();
  }, [router]);

  const handleCreateCode = async () => {
    try {
      const token = localStorage.getItem('token');
      
      if (!token) {
        router.push('/');
        return;
      }

      setCreating(true);
      setError('');

      const response = await fetch('/api/invitation_codes', {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.status === 401) {
        localStorage.removeItem('token');
        router.push('/');
        return;
      }

      if (response.ok) {
        // Refresh the codes list
        await fetchCodes();
      } else {
        const data = await response.json();
        setError(data.msg || 'Failed to create invitation code');
      }
    } catch (err) {
      setError('Connection error. Please try again.');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 dark:bg-black py-8 px-4">
      <main className="w-full max-w-6xl rounded-lg bg-white p-8 shadow-lg dark:bg-zinc-900">
        <div className="mb-6 flex justify-between items-center">
          <Link
            href="/panel"
            className="inline-flex items-center px-4 py-2 rounded-md border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors text-sm font-medium"
          >
            ← Back to Panel
          </Link>
          <button
            onClick={handleCreateCode}
            disabled={creating || loading}
            className="px-4 py-2 rounded-md bg-foreground text-background transition-colors hover:bg-[#383838] dark:hover:bg-[#ccc] disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium"
          >
            {creating ? 'Creating...' : '+ Generate Invitation Code'}
          </button>
        </div>
        <h1 className="text-3xl font-semibold text-black dark:text-zinc-50 mb-6">
          Invitation Codes Page
        </h1>

        {loading && (
          <div className="text-center py-8">
            <p className="text-lg text-zinc-600 dark:text-zinc-400">Loading...</p>
          </div>
        )}

        {error && (
          <div className="rounded-md bg-red-50 p-4 text-sm text-red-800 dark:bg-red-900/20 dark:text-red-400 mb-6">
            {error}
          </div>
        )}

        {!loading && !error && (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-700">
                  <th className="text-left py-3 px-4 text-sm font-semibold text-zinc-700 dark:text-zinc-300">ID</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-zinc-700 dark:text-zinc-300">Invitation Code</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-zinc-700 dark:text-zinc-300">Status</th>
                </tr>
              </thead>
              <tbody>
                {codes.map((code) => (
                  <tr key={code.id} className="border-b border-zinc-100 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
                    <td className="py-3 px-4 text-sm text-black dark:text-zinc-50">{code.id}</td>
                    <td className="py-3 px-4 text-sm text-black dark:text-zinc-50 font-mono">{code.invitation_code}</td>
                    <td className="py-3 px-4 text-sm">
                      {code.used === 1 ? (
                        <span className="px-2 py-1 rounded-full bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300 text-xs font-medium">
                          Used
                        </span>
                      ) : (
                        <span className="px-2 py-1 rounded-full bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300 text-xs font-medium">
                          Available
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && !error && codes.length === 0 && (
          <div className="text-center py-8">
            <p className="text-lg text-zinc-600 dark:text-zinc-400">No invitation codes found.</p>
          </div>
        )}
      </main>
    </div>
  );
}
