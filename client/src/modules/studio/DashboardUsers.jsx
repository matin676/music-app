import { useState, useMemo } from "react";
import toast from "react-hot-toast";
import ConfirmModal from "@/modules/shared/ConfirmModal";
import useUserStore from "@/stores/useUserStore";
import { useUsers, useUpdateUserRole, useDeleteUser } from "@/hooks/queries";
import StatsCard from "./StatsCard";
import AdminDataGrid from "./AdminDataGrid";
import { Skeleton } from "@/modules/shared";

const formatJoined = (dateStr) =>
  new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(dateStr));

export default function DashboardUsers() {
  const { user: currentUser } = useUserStore();
  const { data: users, isLoading } = useUsers();
  const updateRoleMutation = useUpdateUserRole();
  const deleteUserMutation = useDeleteUser();

  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState("joined");
  const [sortDir, setSortDir] = useState("desc");
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [userToDelete, setUserToDelete] = useState(null);

  const stats = useMemo(() => {
    if (!users) return { total: 0, active: 0, admins: 0, newToday: 0 };
    const todayStr = new Date().toISOString().slice(0, 10);
    return {
      total: users.length,
      active: users.filter((u) => u.email_verified).length,
      admins: users.filter((u) => u.role === "admin").length,
      newToday: users.filter(
        (u) => new Date(u.createdAt).toISOString().slice(0, 10) === todayStr,
      ).length,
    };
  }, [users]);

  const filteredUsers = useMemo(() => {
    if (!users) return [];
    const q = searchTerm.toLowerCase();
    const list = users.filter((user) => {
      const matchesSearch =
        !q ||
        user.name?.toLowerCase().includes(q) ||
        user.email?.toLowerCase().includes(q);
      const matchesRole = roleFilter === "all" || user.role === roleFilter;
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "verified"
          ? user.email_verified
          : !user.email_verified);
      return matchesSearch && matchesRole && matchesStatus;
    });

    list.sort((a, b) => {
      const dir = sortDir === "asc" ? 1 : -1;
      if (sortBy === "user")
        return dir * (a.name || "").localeCompare(b.name || "");
      if (sortBy === "role")
        return dir * (a.role || "").localeCompare(b.role || "");
      return dir * (new Date(a.createdAt) - new Date(b.createdAt));
    });

    return list;
  }, [users, searchTerm, roleFilter, statusFilter, sortBy, sortDir]);

  const handleSortChange = (key) => {
    if (sortBy === key) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(key);
      setSortDir(key === "joined" ? "desc" : "asc");
    }
  };

  const handleRoleChange = async (user, nextRole) => {
    if (user.role === nextRole) return;
    try {
      await updateRoleMutation.mutateAsync({
        userId: user._id,
        role: nextRole,
      });
      toast.success(`${user.name} is now ${nextRole}`);
    } catch {
      toast.error("Failed to update role");
    }
  };

  const handleDelete = async () => {
    if (!userToDelete) return;
    try {
      await deleteUserMutation.mutateAsync(userToDelete._id);
      toast.success(`${userToDelete.name} has been removed`);
    } catch {
      toast.error("Failed to delete user");
    } finally {
      setUserToDelete(null);
    }
  };

  const handleToggleRow = (id) => {
    setSelectedUsers((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleToggleAll = (checked) => {
    setSelectedUsers(checked ? filteredUsers.map((u) => u._id) : []);
  };

  const columns = useMemo(
    () => [
      {
        key: "user",
        label: "User",
        width: "minmax(14rem, 1.8fr)",
        sortable: true,
        skeleton: () => (
          <div className="flex items-center gap-3 w-full">
            <Skeleton variant="circle" className="w-10 h-10 shrink-0" />
            <div className="flex-1 space-y-1.5">
              <Skeleton variant="text" className="w-1/2 h-4" />
              <Skeleton variant="text" className="w-2/3 h-3" />
            </div>
          </div>
        ),
        render: (u) => (
          <div className="flex items-center gap-3 min-w-0 w-full">
            <img
              src={u.imageURL || "/logo192.png"}
              referrerPolicy="no-referrer"
              alt={u.name || "User avatar"}
              className="w-10 h-10 rounded-full object-cover shrink-0 border border-white/10 bg-surface-card"
              loading="lazy"
            />
            <div className="flex flex-col min-w-0">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="text-sm font-semibold text-white truncate">
                  {u.name}
                </span>
                {u.email_verified && (
                  <span
                    className="material-symbols-outlined filled text-teal-400 shrink-0 text-[15px]"
                    title="Verified"
                  >
                    verified
                  </span>
                )}
                {u._id === currentUser?._id && (
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-teal-500 text-black uppercase whitespace-nowrap shrink-0">
                    YOU
                  </span>
                )}
              </div>
              <span className="text-xs text-zinc-400 truncate">{u.email}</span>
            </div>
          </div>
        ),
      },
      {
        key: "role",
        label: "Role",
        width: "8rem",
        sortable: true,
        skeleton: () => (
          <Skeleton variant="rect" className="w-20 h-7 rounded-full" />
        ),
        render: (u) =>
          u._id === currentUser?._id ? (
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-teal-500/15 border border-teal-500/35 text-teal-300 capitalize whitespace-nowrap shrink-0">
              {u.role}
            </span>
          ) : (
            <select
              aria-label={`Change role for ${u.name}`}
              value={u.role}
              onChange={(e) => handleRoleChange(u, e.target.value)}
              className={`h-7 px-3 rounded-full text-xs font-bold border capitalize cursor-pointer focus:outline-none whitespace-nowrap shrink-0 ${
                u.role === "admin"
                  ? "bg-teal-500/15 border-teal-500/35 text-teal-300"
                  : "bg-sky-500/10 border-sky-500/30 text-sky-300"
              }`}
            >
              <option value="member" className="bg-surface-card text-white">
                Member
              </option>
              <option value="admin" className="bg-surface-card text-white">
                Admin
              </option>
            </select>
          ),
      },
      {
        key: "joined",
        label: "Joined",
        width: "7.5rem",
        align: "right",
        sortable: true,
        skeleton: () => <Skeleton variant="text" className="w-20 h-3.5" />,
        render: (u) => (
          <span className="text-xs font-mono tabular-nums text-zinc-400 whitespace-nowrap">
            {formatJoined(u.createdAt)}
          </span>
        ),
      },
      {
        key: "actions",
        label: "Actions",
        width: "4.5rem",
        align: "right",
        skeleton: () => (
          <Skeleton variant="rect" className="w-8 h-8 rounded-lg" />
        ),
        render: (u) =>
          u._id !== currentUser?._id ? (
            <div className="flex items-center justify-end whitespace-nowrap shrink-0">
              <button
                type="button"
                onClick={() => setUserToDelete(u)}
                aria-label={`Delete ${u.name}`}
                className="w-8 h-8 rounded-lg bg-red-500/10 hover:bg-red-500 text-red-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                title="Delete User"
              >
                <span className="material-symbols-outlined text-[17px]">
                  delete
                </span>
              </button>
            </div>
          ) : (
            <span className="text-xs text-zinc-600">-</span>
          ),
      },
    ],
    [currentUser?._id],
  );

  return (
    <div className="w-full min-w-0 flex flex-col gap-6 pb-8">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="Total Users"
          value={stats.total}
          icon="group"
          color="#14b8a6"
          change={0}
          trend="neutral"
        />
        <StatsCard
          title="Active Members"
          value={stats.active}
          icon="verified_user"
          color="#34d399"
          change={0}
          trend="neutral"
        />
        <StatsCard
          title="Administrators"
          value={stats.admins}
          icon="admin_panel_settings"
          color="#a78bfa"
          change={0}
          trend="neutral"
        />
        <StatsCard
          title="New Today"
          value={stats.newToday}
          icon="person_add"
          color="#38bdf8"
          change={stats.newToday > 0 ? 100 : 0}
          trend={stats.newToday > 0 ? "up" : "neutral"}
        />
      </div>

      <AdminDataGrid
        columns={columns}
        rows={filteredUsers}
        isLoading={isLoading}
        selectable
        selectedIds={selectedUsers}
        onToggleRow={handleToggleRow}
        onToggleAll={handleToggleAll}
        onClearSelection={() => setSelectedUsers([])}
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        searchPlaceholder="Search users by name or email..."
        searchAriaLabel="Search users"
        sortKey={sortBy}
        sortDir={sortDir}
        onSortChange={handleSortChange}
        filtersSlot={
          <>
            <select
              aria-label="Filter by role"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="h-10 pl-3 pr-8 bg-surface-card border border-white/8 rounded-xl text-sm text-zinc-200 focus:outline-none focus:border-teal-500/60 cursor-pointer"
            >
              <option value="all" className="bg-surface-card">
                All Roles
              </option>
              <option value="admin" className="bg-surface-card">
                Admins
              </option>
              <option value="member" className="bg-surface-card">
                Members
              </option>
            </select>
            <select
              aria-label="Filter by verification status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-10 pl-3 pr-8 bg-surface-card border border-white/8 rounded-xl text-sm text-zinc-200 focus:outline-none focus:border-teal-500/60 cursor-pointer"
            >
              <option value="all" className="bg-surface-card">
                All Status
              </option>
              <option value="verified" className="bg-surface-card">
                Verified
              </option>
              <option value="unverified" className="bg-surface-card">
                Unverified
              </option>
            </select>
          </>
        }
        renderMobileRow={(u, _idx, { selected, onToggle }) => (
          <div className="flex items-center gap-3 min-w-0">
            <input
              type="checkbox"
              aria-label={`Select ${u.name}`}
              checked={selected}
              onChange={onToggle}
              className="w-4 h-4 rounded-sm accent-teal-500 shrink-0"
            />
            <img
              src={u.imageURL || "/logo192.png"}
              referrerPolicy="no-referrer"
              alt={u.name || "User avatar"}
              className="w-10 h-10 rounded-full object-cover shrink-0 border border-white/10"
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5 min-w-0">
                <p className="text-sm font-semibold text-white truncate">
                  {u.name}
                </p>
                <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-white/8 text-teal-300 shrink-0">
                  {u.role}
                </span>
              </div>
              <p className="text-xs text-zinc-400 truncate">{u.email}</p>
            </div>
            {u._id !== currentUser?._id && (
              <button
                type="button"
                aria-label={`Delete ${u.name}`}
                onClick={() => setUserToDelete(u)}
                className="w-8 h-8 rounded-lg bg-red-500/10 hover:bg-red-500 text-red-400 hover:text-white flex items-center justify-center shrink-0"
              >
                <span className="material-symbols-outlined text-[17px]">
                  delete
                </span>
              </button>
            )}
          </div>
        )}
        emptyTitle="No users found matching your filters"
        emptySubtitle="Try clearing the search term or switching filters."
      />

      <ConfirmModal
        isOpen={!!userToDelete}
        onClose={() => setUserToDelete(null)}
        onConfirm={handleDelete}
        title="Delete User"
        message={`Are you sure you want to delete "${userToDelete?.name || ""}"? This action cannot be undone.`}
        confirmLabel="Delete"
      />
    </div>
  );
}
