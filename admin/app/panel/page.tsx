'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

interface User {
  id: number;
  username: string;
  email: string;
  created_at: string;
  updated_at: string;
}

export default function Panel() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const router = useRouter();

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const token = localStorage.getItem('token');
        
        if (!token) {
          router.push('/');
          return;
        }

        const response = await fetch('/api/user/me', {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });

        const data = await response.json();

        if (response.status === 401) {
          // Token invalid or expired
          localStorage.removeItem('token');
          router.push('/');
          return;
        }

        if (response.ok && data.id) {
          setUser(data);
        } else {
          setError(data.msg || 'Failed to fetch user information');
        }
      } catch (err) {
        setError('Connection error. Please try again.');
        router.push('/');
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, [router]);

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return dateString;
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-50 dark:bg-black">
        <main className="w-full max-w-3xl rounded-lg bg-white p-8 shadow-lg dark:bg-zinc-900">
          <div className="text-center">
            <p className="text-lg text-zinc-600 dark:text-zinc-400">Loading...</p>
          </div>
        </main>
      </div>
    );
  }

  if (error && !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-50 dark:bg-black">
        <main className="w-full max-w-3xl rounded-lg bg-white p-8 shadow-lg dark:bg-zinc-900">
          <div className="text-center">
            <p className="text-lg text-red-600 dark:text-red-400">{error}</p>
          </div>
        </main>
      </div>
    );
  }

  const handleLogout = () => {
    localStorage.removeItem('token');
    router.push('/');
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 dark:bg-black py-8 px-4">
      <main className="w-full max-w-3xl rounded-lg bg-white p-8 shadow-lg dark:bg-zinc-900">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-semibold text-black dark:text-zinc-50">
            Admin Panel
          </h1>
          <button
            type="button"
            onClick={handleLogout}
            className="px-4 py-2 rounded-md bg-red-600 text-white transition-colors hover:bg-red-700 text-sm font-medium"
          >
            Logout
          </button>
        </div>
        
        {/* Navigation Links */}
        <div className="mb-8 pb-6 border-b border-zinc-200 dark:border-zinc-700">
          <nav className="flex flex-wrap gap-4">
            <Link
              href="/users"
              className="px-4 py-2 rounded-md bg-foreground text-background transition-colors hover:bg-[#383838] dark:hover:bg-[#ccc] text-sm font-medium"
            >
              Users
            </Link>
            <Link
              href="/server"
              className="px-4 py-2 rounded-md bg-foreground text-background transition-colors hover:bg-[#383838] dark:hover:bg-[#ccc] text-sm font-medium"
            >
              Server
            </Link>
            <Link
              href="/statistics"
              className="px-4 py-2 rounded-md bg-foreground text-background transition-colors hover:bg-[#383838] dark:hover:bg-[#ccc] text-sm font-medium"
            >
              Statistics
            </Link>
            <Link
              href="/invitation_codes"
              className="px-4 py-2 rounded-md bg-foreground text-background transition-colors hover:bg-[#383838] dark:hover:bg-[#ccc] text-sm font-medium"
            >
              Invitation Codes
            </Link>
          </nav>
        </div>
        
        {user && (
          <div className="space-y-6">
            <div className="border-b border-zinc-200 dark:border-zinc-700 pb-4">
              <h2 className="text-xl font-semibold text-black dark:text-zinc-50 mb-4">
                User Information
              </h2>
            </div>
            
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    User ID
                  </label>
                  <p className="text-base text-black dark:text-zinc-50 bg-zinc-50 dark:bg-zinc-800 px-4 py-2 rounded-md">
                    {user.id}
                  </p>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    Username
                  </label>
                  <p className="text-base text-black dark:text-zinc-50 bg-zinc-50 dark:bg-zinc-800 px-4 py-2 rounded-md">
                    {user.username}
                  </p>
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  Email
                </label>
                <p className="text-base text-black dark:text-zinc-50 bg-zinc-50 dark:bg-zinc-800 px-4 py-2 rounded-md">
                  {user.email}
                </p>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    Created At
                  </label>
                  <p className="text-base text-black dark:text-zinc-50 bg-zinc-50 dark:bg-zinc-800 px-4 py-2 rounded-md">
                    {formatDate(user.created_at)}
                  </p>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    Updated At
                  </label>
                  <p className="text-base text-black dark:text-zinc-50 bg-zinc-50 dark:bg-zinc-800 px-4 py-2 rounded-md">
                    {formatDate(user.updated_at)}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
