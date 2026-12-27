import { useMemo, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  FileDown,
  Pencil,
  Plus,
  Search,
  Shield,
  Trash2,
  UserCheck,
  UserPlus,
  UserX,
  X,
} from 'lucide-react';
import type { ManagedUserRecord, Role } from '../../../models/nsangizaModels';
import { RWANDA_DISTRICTS_BY_PROVINCE } from '../../../models/rwandaLocations';
import { optimizeCloudinaryUrl } from '../../../services/cloudinary';
import { CloudinaryImageUploader } from '../CloudinaryImageUploader';

interface AdminUsersPanelProps {
  users: ManagedUserRecord[];
  currentAdminId: string;
  onAddUser: (input: Omit<ManagedUserRecord, 'id' | 'createdAt'>) => void;
  onUpdateUser: (id: string, patch: Partial<ManagedUserRecord>) => void;
  onDeleteUser: (id: string) => void;
  superAdminRegistrationOpen: boolean;
  onUpdateSuperAdminRegistration: (open: boolean) => void;
  onExportUsersPdf?: () => void;
}

const ALL_ROLES: { value: Role; label: string }[] = [
  { value: 'USER', label: 'Member (USER)' },
  { value: 'PROFESSIONAL', label: 'Professional' },
  { value: 'MODERATOR', label: 'Moderator' },
  { value: 'SUPERVISOR', label: 'Supervisor' },
  { value: 'ADMIN', label: 'Admin' },
  { value: 'SUPER_ADMIN', label: 'Super Admin' },
];

function roleBadgeClass(role: Role): string {
  if (role === 'SUPER_ADMIN' || role === 'ADMIN') {
    return 'bg-[#173812] text-white';
  }
  if (role === 'PROFESSIONAL') {
    return 'bg-[#e8f8e8] text-[#173812] border border-[#b9e0b5]';
  }
  if (role === 'MODERATOR' || role === 'SUPERVISOR') {
    return 'bg-sky-50 text-sky-900 border border-sky-200';
  }
  return 'bg-[#f4f7f4] text-[#3a4f38] border border-[#dce8db]';
}

function initialsOf(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

export function AdminUsersPanel({
  users,
  currentAdminId,
  onAddUser,
  onUpdateUser,
  onDeleteUser,
  superAdminRegistrationOpen,
  onUpdateSuperAdminRegistration,
  onExportUsersPdf,
}: AdminUsersPanelProps) {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'ALL' | Role>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'SUSPENDED'>('ALL');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [phone, setPhone] = useState('+25078');
  const [district, setDistrict] = useState('Gasabo');
  const [role, setRole] = useState<Role>('USER');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setEmail('');
    setUsername('');
    setPhone('+25078');
    setDistrict('Gasabo');
    setRole('USER');
    setAvatarUrl('');
    setFormError(null);
  };

  const startEdit = (user: ManagedUserRecord) => {
    setEditingId(user.id);
    setName(user.name);
    setEmail(user.email);
    setUsername(user.username ?? '');
    setPhone(user.phone);
    setDistrict(user.district);
    setRole(user.role);
    setAvatarUrl(user.avatarUrl ?? '');
    setFormError(null);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanUsername = username.trim().toLowerCase();
    if (cleanName.length < 2) {
      setFormError('Enter a full name (at least 2 characters).');
      return;
    }
    if (!cleanEmail.includes('@') || !cleanEmail.includes('.')) {
      setFormError('Enter a valid email address.');
      return;
    }
    if (cleanUsername && !/^[a-z0-9][a-z0-9._-]{2,59}$/.test(cleanUsername)) {
      setFormError(
        'Username must use 3-60 letters, numbers, dots, underscores, or hyphens and start with a letter or number.'
      );
      return;
    }
    if (editingId) {
      onUpdateUser(editingId, {
        name: cleanName,
        email: cleanEmail,
        ...(cleanUsername ? { username: cleanUsername } : {}),
        phone: phone.trim(),
        district,
        role,
        avatarUrl: avatarUrl.trim() || undefined,
      });
      resetForm();
      return;
    }
    onAddUser({
      name: cleanName,
      email: cleanEmail,
      ...(cleanUsername ? { username: cleanUsername } : {}),
      phone: phone.trim(),
      district,
      role,
      status: 'ACTIVE',
      avatarUrl: avatarUrl.trim() || undefined,
    });
    resetForm();
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'ALL' && u.role !== roleFilter) return false;
      if (statusFilter !== 'ALL' && u.status !== statusFilter) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.username?.toLowerCase().includes(q) ?? false) ||
        u.district.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q)
      );
    });
  }, [users, search, roleFilter, statusFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[#d6e8d5] bg-[#f4fbf3] px-5 py-3.5 text-[13px] text-[#173812]">
        <p className="flex flex-1 items-start gap-2.5">
          <Shield className="mt-0.5 h-4 w-4 shrink-0 text-[#458f38]" aria-hidden="true" />
          <span>
            <strong>Account &amp; Role Administration:</strong> Manage platform roles,
            profile images, districts, and active status. Private member check-ins and
            1-to-1 consultation chats remain strictly invisible to administrators.
          </span>
        </p>
        {onExportUsersPdf && (
          <button
            type="button"
            onClick={onExportUsersPdf}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-[6px] bg-[#173812] px-3.5 py-2 text-[12.5px] font-medium text-white hover:bg-[#102a0c]"
          >
            <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
            Export Users PDF
          </button>
        )}
      </div>

      <div className="flex flex-col gap-4 rounded-[14px] border border-[#dfeee0] bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#e8f8e8] text-[#173812]">
            <UserPlus className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-[15px] font-semibold text-[#0d210b]">
              Public Super Admin registration
            </h2>
            <p className="mt-0.5 text-[12.5px] leading-[1.5] text-[#4a5e48]">
              {superAdminRegistrationOpen
                ? 'Open. Anyone with the footer Admin link can register a Super Admin account.'
                : 'Closed. Only an existing Super Admin can create new accounts from this panel.'}
            </p>
            <p className="mt-1 text-[11.5px] text-[#698067]">
              Member and Professional registration always remain open. Only a Super Admin can
              change this setting.
            </p>
          </div>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={superAdminRegistrationOpen}
          aria-label="Toggle public Super Admin registration"
          onClick={() => onUpdateSuperAdminRegistration(!superAdminRegistrationOpen)}
          className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full p-1 transition-colors ${
            superAdminRegistrationOpen ? 'bg-[#173812]' : 'bg-[#cfdccd]'
          }`}
        >
          <span
            className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${
              superAdminRegistrationOpen ? 'translate-x-5' : 'translate-x-0'
            }`}
          />
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="rounded-[14px] border border-[#dfeee0] bg-white p-6 xl:col-span-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[17px] font-semibold text-[#0d210b]">
              {editingId ? 'Edit Account & Role' : 'Create User Account'}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex cursor-pointer items-center gap-1 text-[12px] font-medium text-[#4a5e48] hover:text-[#173812]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Cancel
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="mt-4 space-y-3">
            <div>
              <label className="mb-1 block text-[12px] font-medium text-[#173812]">
                Full name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Keza Marie"
                className="h-[38px] w-full rounded-[6px] border border-[#cfe2ce] px-3 text-[13px] focus:border-[#5db14d] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[12px] font-medium text-[#173812]">
                Email address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="user@example.rw"
                className="h-[38px] w-full rounded-[6px] border border-[#cfe2ce] px-3 text-[13px] focus:border-[#5db14d] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[12px] font-medium text-[#173812]">
                Username (optional)
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. keza.marie"
                className="h-[38px] w-full rounded-[6px] border border-[#cfe2ce] px-3 text-[13px] focus:border-[#5db14d] focus:outline-none"
              />
              <p className="mt-1 text-[11.5px] text-[#698067]">
                Can be used to sign in alongside the email address.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[#173812]">
                  Phone
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+250788..."
                  className="h-[38px] w-full rounded-[6px] border border-[#cfe2ce] px-3 text-[13px] focus:border-[#5db14d] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[#173812]">
                  District
                </label>
                <select
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="h-[38px] w-full rounded-[6px] border border-[#cfe2ce] bg-white px-2.5 text-[13px] focus:border-[#5db14d] focus:outline-none"
                >
                  {RWANDA_DISTRICTS_BY_PROVINCE.map((group) => (
                    <optgroup key={group.province} label={group.province}>
                      {group.districts.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[12px] font-medium text-[#173812]">
                Platform role
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as Role)}
                className="h-[38px] w-full rounded-[6px] border border-[#cfe2ce] bg-white px-3 text-[13px] focus:border-[#5db14d] focus:outline-none"
              >
                {ALL_ROLES.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <CloudinaryImageUploader
              label="Profile avatar (optional)"
              value={avatarUrl}
              onChange={setAvatarUrl}
              folder="nsangiza-hub/users"
              maxWidth={480}
              compact
            />

            {formError && (
              <p className="text-[12px] font-medium text-rose-700">{formError}</p>
            )}

            <button
              type="submit"
              className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-[6px] bg-[#5db14d] py-2.5 text-[13px] font-medium text-white hover:bg-[#4ea03f]"
            >
              {editingId ? (
                <>
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Save Changes
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Add User Account
                </>
              )}
            </button>
          </form>
        </div>

        <div className="rounded-[14px] border border-[#dfeee0] bg-white p-6 xl:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ebf3ea] pb-4">
            <div>
              <h2 className="text-[18px] font-semibold text-[#0d210b]">
                Users &amp; Roles ({filtered.length})
              </h2>
              <p className="text-[12.5px] text-[#4a5e48]">
                Assign roles directly, update districts, or suspend accounts.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6b8069]"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search name, email, username..."
                  className="h-[36px] w-[190px] rounded-[6px] border border-[#cfe2ce] pl-8 pr-2.5 text-[12.5px] focus:border-[#5db14d] focus:outline-none"
                />
              </div>
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value as 'ALL' | Role)}
                aria-label="Filter by role"
                className="h-[36px] rounded-[6px] border border-[#cfe2ce] bg-white px-2.5 text-[12.5px]"
              >
                <option value="ALL">All Roles</option>
                {ALL_ROLES.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
              <select
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as 'ALL' | 'ACTIVE' | 'SUSPENDED')
                }
                aria-label="Filter by status"
                className="h-[36px] rounded-[6px] border border-[#cfe2ce] bg-white px-2.5 text-[12.5px]"
              >
                <option value="ALL">All Status</option>
                <option value="ACTIVE">Active</option>
                <option value="SUSPENDED">Suspended</option>
              </select>
            </div>
          </div>

          {filtered.length === 0 ? (
            <p className="mt-6 rounded-[8px] border border-dashed border-[#cfe2ce] bg-[#f7fcf6] p-8 text-center text-[13px] text-[#4a5e48]">
              No accounts match your current filter.
            </p>
          ) : (
            <div className="mt-2 divide-y divide-[#ebf3ea]">
              {filtered.map((user) => {
                const isSelf = user.id === currentAdminId;
                return (
                  <div
                    key={user.id}
                    className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      {user.avatarUrl ? (
                        <img
                          src={optimizeCloudinaryUrl(user.avatarUrl, 160)}
                          alt={user.name}
                          loading="lazy"
                          decoding="async"
                          className="h-11 w-11 shrink-0 rounded-full border border-[#d6e8d5] object-cover"
                        />
                      ) : (
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#e8f8e8] text-[13px] font-semibold text-[#173812]">
                          {initialsOf(user.name)}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate font-semibold text-[#0d210b]">
                            {user.name}
                          </p>
                          <span
                            className={`rounded-[5px] px-2 py-0.5 text-[10.5px] font-semibold ${roleBadgeClass(
                              user.role
                            )}`}
                          >
                            {user.role.replace('_', ' ')}
                          </span>
                          {user.status === 'SUSPENDED' && (
                            <span className="rounded-[5px] bg-rose-50 px-2 py-0.5 text-[10.5px] font-semibold text-rose-700 border border-rose-200">
                              Suspended
                            </span>
                          )}
                        </div>
                        <p className="truncate text-[12.5px] text-[#4a5e48]">
                          {user.username ? `@${user.username} · ` : ''}
                          {user.email} · {user.district}
                          {user.phone ? ` · ${user.phone}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-1.5 xl:flex-nowrap">
                      <select
                        value={user.role}
                        aria-label={`Role for ${user.name}`}
                        disabled={isSelf}
                        onChange={(e) =>
                          onUpdateUser(user.id, { role: e.target.value as Role })
                        }
                        className="h-[32px] max-w-[126px] rounded-[6px] border border-[#cfe2ce] bg-white px-2 text-[11.5px] font-medium text-[#173812] disabled:opacity-60"
                      >
                        {ALL_ROLES.map((item) => (
                          <option key={item.value} value={item.value}>
                            {item.label}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={() => startEdit(user)}
                        aria-label={`Edit ${user.name}`}
                        className="cursor-pointer rounded-[6px] border border-[#cfe2ce] p-1.5 text-[#173812] hover:bg-[#e8f8e8]"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>

                      {!isSelf && (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateUser(user.id, {
                              status:
                                user.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE',
                            })
                          }
                          title={
                            user.status === 'ACTIVE'
                              ? 'Suspend account'
                              : 'Activate account'
                          }
                          className={`inline-flex cursor-pointer items-center gap-1 rounded-[6px] border px-2 py-1.5 text-[11.5px] font-medium ${
                            user.status === 'ACTIVE'
                              ? 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                              : 'border-[#b9e0b5] bg-[#e8f8e8] text-[#173812] hover:bg-[#d8f1d7]'
                          }`}
                        >
                          {user.status === 'ACTIVE' ? (
                            <>
                              <UserX className="h-3.5 w-3.5" aria-hidden="true" />
                              <span className="hidden sm:inline">Suspend</span>
                            </>
                          ) : (
                            <>
                              <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                              <span className="hidden sm:inline">Activate</span>
                            </>
                          )}
                        </button>
                      )}

                      {!isSelf &&
                        (confirmDeleteId === user.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteUser(user.id);
                                setConfirmDeleteId(null);
                              }}
                              className="cursor-pointer rounded-[6px] bg-rose-600 px-2.5 py-1 text-[11.5px] font-medium text-white hover:bg-rose-700"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="cursor-pointer rounded-[6px] border border-[#cfe2ce] px-2 py-1 text-[11.5px] text-[#4a5e48]"
                            >
                              No
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(user.id)}
                            aria-label={`Remove ${user.name}`}
                            className="cursor-pointer rounded-[6px] p-1.5 text-[#7a8f78] hover:bg-rose-50 hover:text-rose-700"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
