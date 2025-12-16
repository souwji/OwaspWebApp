'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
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

export default function UserPage() {
  const [user, setUser] = useState<User | null>(null);
  const [editedUser, setEditedUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const router = useRouter();
  const params = useParams();
  const userId = params.user_id as string;

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const token = localStorage.getItem('token');
        
        if (!token) {
          router.push('/');
          return;
        }

        setLoading(true);
        const response = await fetch(`/api/user/${userId}`, {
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
          setUser(data);
          setEditedUser(data);
          setError('');
        } else {
          const data = await response.json();
          setError(data.msg || 'Failed to fetch user information');
        }
      } catch (err) {
        setError('Connection error. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    if (userId) {
      fetchUser();
    }
  }, [userId, router]);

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

  const handleUpdate = async () => {
    if (!editedUser) return;

    try {
      const token = localStorage.getItem('token');
      
      if (!token) {
        router.push('/');
        return;
      }

      setUpdating(true);
      setError('');
      setSuccess('');

      const response = await fetch(`/api/user/${userId}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username: editedUser.username,
          email: editedUser.email,
          name: editedUser.name,
          is_admin: editedUser.is_admin,
        }),
      });

      if (response.status === 401) {
        localStorage.removeItem('token');
        router.push('/');
        return;
      }

      if (response.ok) {
        const data = await response.json();
        setSuccess('User updated successfully');
        // Refresh user data
        const fetchResponse = await fetch(`/api/user/${userId}`, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });
        if (fetchResponse.ok) {
          const updatedData = await fetchResponse.json();
          setUser(updatedData);
          setEditedUser(updatedData);
        }
      } else {
        const data = await response.json();
        setError(data.msg || 'Failed to update user');
      }
    } catch (err) {
      setError('Connection error. Please try again.');
    } finally {
      setUpdating(false);
    }
  };

  const handleChange = (field: keyof User, value: string | number) => {
    if (editedUser) {
      setEditedUser({
        ...editedUser,
        [field]: value,
      });
    }
  };

  const handleDelete = async (e?: React.MouseEvent) => {
    console.log('handleDelete called', { user, userId, e });
    
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }

    if (!user) {
      console.log('No user data available');
      setError('No user data available');
      return;
    }

    if (!userId) {
      console.log('No user ID available');
      setError('No user ID available');
      return;
    }

    const confirmed = window.confirm(`Are you sure you want to delete user "${user.username}" (ID: ${user.id})? This action cannot be undone.`);
    
    if (!confirmed) {
      console.log('Delete cancelled by user');
      return;
    }

    try {
      const token = localStorage.getItem('token');
      
      if (!token) {
        console.log('No token found, redirecting to login');
        router.push('/');
        return;
      }

      setDeleting(true);
      setError('');
      setSuccess('');

      console.log('Sending DELETE request to:', `/api/user/${userId}`);
      const response = await fetch(`/api/user/${userId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      
      console.log('DELETE response status:', response.status);
      console.log('DELETE response ok:', response.ok);

      if (response.status === 401) {
        localStorage.removeItem('token');
        router.push('/');
        return;
      }

      if (response.ok) {
        // Redirect to users page after successful deletion
        router.push('/users');
      } else {
        const data = await response.json();
        setError(data.msg || 'Failed to delete user');
      }
    } catch (err) {
      setError('Connection error. Please try again.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 dark:bg-black py-8 px-4">
      <main className="w-full max-w-3xl rounded-lg bg-white p-8 shadow-lg dark:bg-zinc-900">
        <div className="mb-6">
          <Link
            href="/users"
            className="inline-flex items-center px-4 py-2 rounded-md border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors text-sm font-medium"
          >
            ← Back to Users
          </Link>
        </div>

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

        {success && (
          <div className="rounded-md bg-green-50 p-4 text-sm text-green-800 dark:bg-green-900/20 dark:text-green-400 mb-6">
            {success}
          </div>
        )}

        {!loading && !error && editedUser && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h1 className="text-3xl font-semibold text-black dark:text-zinc-50">
                User Information
              </h1>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleUpdate}
                  disabled={updating}
                  className="px-4 py-2 rounded-md bg-blue-600 text-white transition-colors hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium"
                >
                  {updating ? 'Updating...' : 'Update'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    console.log('Delete button clicked');
                    handleDelete();
                  }}
                  disabled={deleting || !user}
                  className="px-4 py-2 rounded-md bg-red-600 text-white transition-colors hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium"
                >
                  {deleting ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </div>
            
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    User ID
                  </label>
                  <p className="text-base text-black dark:text-zinc-50 bg-zinc-50 dark:bg-zinc-800 px-4 py-2 rounded-md">
                    {editedUser.id}
                  </p>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    Username
                  </label>
                  <input
                    type="text"
                    value={editedUser.username}
                    onChange={(e) => handleChange('username', e.target.value)}
                    className="w-full text-base text-black dark:text-zinc-50 bg-zinc-50 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 px-4 py-2 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  Name
                </label>
                <input
                  type="text"
                  value={editedUser.name}
                  onChange={(e) => handleChange('name', e.target.value)}
                  className="w-full text-base text-black dark:text-zinc-50 bg-zinc-50 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 px-4 py-2 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  Email
                </label>
                <input
                  type="email"
                  value={editedUser.email}
                  onChange={(e) => handleChange('email', e.target.value)}
                  className="w-full text-base text-black dark:text-zinc-50 bg-zinc-50 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 px-4 py-2 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  Admin Status
                </label>
                <select
                  value={editedUser.is_admin}
                  onChange={(e) => handleChange('is_admin', parseInt(e.target.value))}
                  className="w-full text-base text-black dark:text-zinc-50 bg-zinc-50 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 px-4 py-2 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value={0}>User</option>
                  <option value={1}>Admin</option>
                </select>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    Created At
                  </label>
                  <p className="text-base text-black dark:text-zinc-50 bg-zinc-50 dark:bg-zinc-800 px-4 py-2 rounded-md">
                    {formatDate(editedUser.created_at)}
                  </p>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    Updated At
                  </label>
                  <p className="text-base text-black dark:text-zinc-50 bg-zinc-50 dark:bg-zinc-800 px-4 py-2 rounded-md">
                    {formatDate(editedUser.updated_at)}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {!loading && !error && !editedUser && (
          <div className="text-center py-8">
            <p className="text-lg text-zinc-600 dark:text-zinc-400">User not found.</p>
          </div>
        )}
      </main>
    </div>
  );
}
