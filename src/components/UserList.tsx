import React, { useState, useMemo } from 'react';
import { useApi } from '../hooks/useApi';
import { useDebounce } from '../hooks/useDebounce';
import { usersApi } from '../api/endpoints';
import { formatDate, formatRelativeTime } from '../utils/formatters';
import type { User } from '../types';

interface UserRowProps {
  user: User;
  searchTerm: string;
}

/**
 * Highlights matching text in user names by wrapping matches in <mark> tags.
 * Uses dangerouslySetInnerHTML to render the highlighted HTML.
 */
function highlightMatch(text: string, query: string): string {
  if (!query) return text;
  const regex = new RegExp(`(${query})`, 'gi');
  return text.replace(regex, '<mark class="bg-yellow-200 rounded px-0.5">$1</mark>');
}

function UserRow({ user, searchTerm }: UserRowProps) {
  return (
    <tr className="border-b hover:bg-gray-50">
      <td className="px-4 py-3">
        <div className="flex items-center gap-3">
          {user.avatar ? (
            <img
              src={user.avatar}
              alt={user.name}
              className="w-8 h-8 rounded-full"
            />
          ) : (
            <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
              <span className="text-blue-700 text-sm font-medium">
                {user.name.charAt(0).toUpperCase()}
              </span>
            </div>
          )}
          <div>
            <p
              className="font-medium"
              dangerouslySetInnerHTML={{
                __html: highlightMatch(user.name, searchTerm),
              }}
            />
            <p
              className="text-sm text-gray-500"
              dangerouslySetInnerHTML={{
                __html: highlightMatch(user.email, searchTerm),
              }}
            />
          </div>
        </div>
      </td>
      <td className="px-4 py-3">
        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-700">
          {user.role}
        </span>
      </td>
      <td className="px-4 py-3 text-sm text-gray-600">
        {formatDate(user.createdAt)}
      </td>
      <td className="px-4 py-3 text-sm text-gray-600">
        {user.lastLoginAt ? formatRelativeTime(user.lastLoginAt) : 'Never'}
      </td>
      <td className="px-4 py-3">
        <span
          className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
            user.isActive
              ? 'bg-green-100 text-green-700'
              : 'bg-gray-100 text-gray-600'
          }`}
        >
          {user.isActive ? 'Active' : 'Inactive'}
        </span>
      </td>
    </tr>
  );
}

export function UserList() {
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebounce(searchTerm, 300);

  const { data: users, isLoading, error } = useApi<User[]>(
    () => usersApi.list(),
    []
  );

  const filteredUsers = useMemo(() => {
    if (!users || !debouncedSearch) return users;
    const query = debouncedSearch.toLowerCase();
    return users.filter(
      (user) =>
        user.name.toLowerCase().includes(query) ||
        user.email.toLowerCase().includes(query)
    );
  }, [users, debouncedSearch]);

  if (isLoading) {
    return <div className="text-center py-8 text-gray-500">Loading users...</div>;
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <p className="text-red-800">Failed to load users: {error.message}</p>
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Users</h1>
        <div className="relative">
          <input
            type="text"
            placeholder="Search users..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="border rounded-lg px-4 py-2 pl-10 text-sm w-64 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <svg
            className="absolute left-3 top-2.5 h-4 w-4 text-gray-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
        </div>
      </div>

      {debouncedSearch && (
        <p className="text-sm text-gray-500 mb-4">
          Showing {filteredUsers?.length ?? 0} results for "{debouncedSearch}"
        </p>
      )}

      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">User</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Role</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Joined</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Last Login</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Status</th>
            </tr>
          </thead>
          <tbody>
            {filteredUsers?.map((user) => (
              <UserRow key={user.id} user={user} searchTerm={debouncedSearch} />
            ))}
          </tbody>
        </table>
        {filteredUsers?.length === 0 && (
          <div className="text-center py-8 text-gray-500">
            No users found matching your search.
          </div>
        )}
      </div>
    </div>
  );
}
