'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

interface User {
  id: number;
  username: string;
  email: string;
  name: string;
  created_at: string;
  updated_at: string;
  is_admin: number;
}

export default function Users() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleting, setDeleting] = useState<number | null>(null);
  const router = useRouter();


  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return dateString;
    }
  };

  const fetchUsers = async () => {
    try {
      const token = localStorage.getItem('token');
      
      if (!token) {
        router.push('/');
        return;
      }

      setLoading(true);
      const response = await fetch('/api/users', {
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
        setUsers(data);
        setError('');
      } else {
        const data = await response.json();
        setError(data.msg || 'Failed to fetch users');
      }
    } catch (err) {
      setError('Connection error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [router]);

  const handleEdit = (userId: number) => {
    router.push(`/user/${userId}`);
  };

  const handleDelete = async (userId: number) => {
    const user = users.find(u => u.id === userId);
    const confirmed = window.confirm(
      `Are you sure you want to delete user "${user?.username || userId}" (ID: ${userId})? This action cannot be undone.`
    );
    
    if (!confirmed) return;

    try {
      const token = localStorage.getItem('token');
      
      if (!token) {
        router.push('/');
        return;
      }

      setDeleting(userId);
      setError('');

      const response = await fetch(`/api/user/${userId}`, {
        method: 'DELETE',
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
        // Refresh the users list
        await fetchUsers();
      } else {
        const data = await response.json();
        setError(data.msg || 'Failed to delete user');
      }
    } catch (err) {
      setError('Connection error. Please try again.');
    } finally {
      setDeleting(null);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 dark:bg-black py-8 px-4">
      <main className="w-full max-w-6xl rounded-lg bg-white p-8 shadow-lg dark:bg-zinc-900">
        <div className="mb-6">
          <Link
            href="/panel"
            className="inline-flex items-center px-4 py-2 rounded-md border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors text-sm font-medium"
          >
            ← Back to Panel
          </Link>
        </div>
        <h1 className="text-3xl font-semibold text-black dark:text-zinc-50 mb-6">
          Users Page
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
                  <th className="text-left py-3 px-4 text-sm font-semibold text-zinc-700 dark:text-zinc-300">Username</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-zinc-700 dark:text-zinc-300">Name</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-zinc-700 dark:text-zinc-300">Email</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-zinc-700 dark:text-zinc-300">Admin</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-zinc-700 dark:text-zinc-300">Created At</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-zinc-700 dark:text-zinc-300">Updated At</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-zinc-700 dark:text-zinc-300">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id} className="border-b border-zinc-100 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
                    <td className="py-3 px-4 text-sm text-black dark:text-zinc-50">
                      <Link
                        href={`/user/${user.id}`}
                        className="text-blue-600 dark:text-blue-400 hover:underline"
                      >
                        {user.id}
                      </Link>
                    </td>
                    <td className="py-3 px-4 text-sm text-black dark:text-zinc-50">{user.username}</td>
                    <td className="py-3 px-4 text-sm text-black dark:text-zinc-50">{user.name}</td>
                    <td className="py-3 px-4 text-sm text-black dark:text-zinc-50">{user.email}</td>
                    <td className="py-3 px-4 text-sm">
                      {user.is_admin === 1 ? (
                        <span className="px-2 py-1 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300 text-xs font-medium">
                          Admin
                        </span>
                      ) : (
                        <span className="px-2 py-1 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 text-xs font-medium">
                          User
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-sm text-zinc-600 dark:text-zinc-400">{formatDate(user.created_at)}</td>
                    <td className="py-3 px-4 text-sm text-zinc-600 dark:text-zinc-400">{formatDate(user.updated_at)}</td>
                    <td className="py-3 px-4">
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleEdit(user.id)}
                          className="px-3 py-1 rounded-md bg-blue-600 text-white text-xs font-medium hover:bg-blue-700 transition-colors"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(user.id)}
                          disabled={deleting === user.id}
                          className="px-3 py-1 rounded-md bg-red-600 text-white text-xs font-medium hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {deleting === user.id ? 'Deleting...' : 'Delete'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && !error && users.length === 0 && (
          <div className="text-center py-8">
            <p className="text-lg text-zinc-600 dark:text-zinc-400">No users found.</p>
          </div>
        )}
      </main>
    </div>
  );
}
