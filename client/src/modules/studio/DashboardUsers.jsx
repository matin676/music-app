import React, { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";

import toast from "react-hot-toast";
import ConfirmModal from "@/modules/shared/ConfirmModal";

import useUserStore from "@/stores/useUserStore";
import {
  useUsers,
  useUpdateUserRole,
  useDeleteUser,
} from "@/hooks/queries";
import StatsCard from "./StatsCard";

// DashboardUserCard Component
export const DashboardUserCard = ({
  data,
  index,
  currentUserId,
  onUpdateRole,
  onDelete,
  isSelected,
  onSelect,
}) => {
  const [isRoleMenuOpen, setIsRoleMenuOpen] = useState(false);
  const createdAt = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(data.createdAt));

  const handleRoleUpdate = async (newRole) => {
    if (data.role === newRole) return;
    try {
      await onUpdateRole({ userId: data._id, role: newRole });
      setIsRoleMenuOpen(false);
      toast.success(`${data.name} is now ${newRole}`);
    } catch (error) {
      toast.error("Failed to update role");
    }
  };

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const handleDelete = async () => {
    try {
      await onDelete(data._id);
      toast.success(`${data.name} has been removed`);
    } catch (error) {
      toast.error("Failed to delete user");
    }
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ delay: index * 0.03 }}
      className={`group relative grid grid-cols-[auto_auto_1fr_auto] md:grid-cols-[auto_auto_2fr_1fr_1fr_auto] gap-4 items-center p-3 md:p-4 rounded-xl transition-all border ${
        isSelected
          ? "bg-amber-500/10 border-amber-500/40"
          : "bg-[#13131b]/70 hover:bg-[#191924] border-white/[0.06] hover:border-white/[0.12]"
      }`}
    >
      {/* Checkbox */}
      <div className="flex items-center justify-center">
        <input
          type="checkbox"
          aria-label={`Select ${data.name}`}
          checked={isSelected}
          onChange={() => onSelect(data._id)}
          className="w-4 h-4 rounded-sm accent-amber-500 cursor-pointer"
        />
      </div>

      {/* Avatar */}
      <div className="relative">
        <div className="w-10 h-10 md:w-12 md:h-12 rounded-full overflow-hidden ring-1 ring-white/10 bg-[#0d0d14]">
          <img
            src={data.imageURL || "/logo192.png"}
            referrerPolicy="no-referrer"
            alt={data.name || "User avatar"}
            className="w-full h-full object-cover"
            loading="lazy"
          />
        </div>
      </div>

      {/* User Info */}
      <div className="flex flex-col min-w-0 mr-auto">
        <div className="flex items-center gap-1.5">
          <span className="text-sm md:text-base font-bold text-white truncate">
            {data.name}
          </span>
          {data.email_verified && (
            <span
              className="material-symbols-outlined filled text-amber-400 shrink-0 text-[16px]"
              title="Verified"
            >
              verified
            </span>
          )}
          {data._id === currentUserId && (
            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-500 text-zinc-950 uppercase">
              YOU
            </span>
          )}
        </div>
        <span className="text-xs text-zinc-400 truncate">{data.email}</span>
      </div>

      {/* Role Badge */}
      <div className="hidden md:flex flex-col items-start gap-1">
        <span className="text-[10px] uppercase font-bold text-zinc-500 tracking-wider">
          Role
        </span>
        <div className="relative">
          <button
            type="button"
            onClick={() =>
              data._id !== currentUserId && setIsRoleMenuOpen(!isRoleMenuOpen)
            }
            className={`px-3 py-1 rounded-full text-xs font-bold border transition-colors flex items-center gap-1 capitalize ${
              data.role === "admin"
                ? "bg-amber-500/15 border-amber-500/40 text-amber-300"
                : "bg-sky-500/10 border-sky-500/30 text-sky-300"
            } ${data._id !== currentUserId ? "cursor-pointer hover:brightness-110" : "cursor-default"}`}
          >
            {data.role}
            {data._id !== currentUserId && (
              <span className="material-symbols-outlined text-[14px]">
                arrow_drop_down
              </span>
            )}
          </button>

          {/* Role Dropdown */}
          {isRoleMenuOpen && (
            <div className="absolute top-full left-0 mt-1.5 w-32 bg-[#161621] border border-white/[0.1] rounded-xl shadow-2xl z-50 overflow-hidden py-1">
              {["admin", "member"].map((role) => (
                <button
                  type="button"
                  key={role}
                  onClick={() => handleRoleUpdate(role)}
                  className={`w-full text-left px-3.5 py-2 text-xs font-semibold hover:bg-white/[0.06] transition-colors ${
                    data.role === role ? "text-amber-400" : "text-zinc-300"
                  }`}
                >
                  {role.charAt(0).toUpperCase() + role.slice(1)}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Joined Date */}
      <div className="hidden md:flex flex-col items-start gap-1 text-zinc-400">
        <span className="text-[10px] uppercase font-bold text-zinc-500 tracking-wider">
          Joined
        </span>
        <span className="text-xs font-mono font-medium text-zinc-300">
          {createdAt}
        </span>
      </div>

      {/* Actions */}
      <div className="flex justify-end relative">
        {data._id !== currentUserId && (
          <div className="opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity flex gap-2">
            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={() => setShowDeleteConfirm(true)}
              aria-label={`Delete ${data.name}`}
              className="w-8 h-8 rounded-lg bg-red-500/10 hover:bg-red-500 text-red-400 hover:text-white flex items-center justify-center transition-colors"
              title="Delete User"
            >
              <span className="material-symbols-outlined text-[17px]">
                delete
              </span>
            </motion.button>
          </div>
        )}
      </div>

      <ConfirmModal
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={handleDelete}
        title="Delete User"
        message={`Are you sure you want to delete "${data.name}"? This action cannot be undone.`}
        confirmLabel="Delete"
      />
    </motion.div>
  );
};

export default function DashboardUsers() {
  const { user: currentUser } = useUserStore();
  const { data: users, isLoading } = useUsers();
  const updateRoleMutation = useUpdateUserRole();
  const deleteUserMutation = useDeleteUser();

  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedUsers, setSelectedUsers] = useState([]);

  // Stats
  const stats = useMemo(() => {
    if (!users) return { total: 0, active: 0, admins: 0, newToday: 0 };
    const today = new Date();
    const todayStr = today.toISOString().slice(0, 10);
    return {
      total: users.length,
      active: users.filter((u) => u.email_verified).length,
      admins: users.filter((u) => u.role === "admin").length,
      newToday: users.filter(
        (u) => new Date(u.createdAt).toISOString().slice(0, 10) === todayStr,
      ).length,
    };
  }, [users]);

  // Filtering
  const filteredUsers = useMemo(() => {
    if (!users) return [];
    return users.filter((user) => {
      const matchesSearch =
        user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesRole = roleFilter === "all" || user.role === roleFilter;
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "verified"
          ? user.email_verified
          : !user.email_verified);

      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [users, searchTerm, roleFilter, statusFilter]);

  const handleSelectUser = (id) => {
    if (selectedUsers.includes(id)) {
      setSelectedUsers(selectedUsers.filter((uid) => uid !== id));
    } else {
      setSelectedUsers([...selectedUsers, id]);
    }
  };

  const handleSelectAll = () => {
    if (selectedUsers.length === filteredUsers.length) {
      setSelectedUsers([]);
    } else {
      setSelectedUsers(filteredUsers.map((u) => u._id));
    }
  };

  return (
    <div className="w-full flex flex-col gap-6 pb-8">
      {/* Header & Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="Total Users"
          value={stats.total}
          icon="group"
          color="#f59e0b"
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

      {/* Control Bar */}
      <div className="flex flex-col md:flex-row gap-3.5 justify-between items-center bg-[#13131b] p-4 rounded-2xl border border-white/[0.08]">
        {/* Search */}
        <div className="relative w-full md:w-96 group">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 group-focus-within:text-amber-400 transition-colors">
            search
          </span>
          <input
            type="text"
            placeholder="Search users by name, email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full h-10 pl-10 pr-4 bg-[#0d0d14] border border-white/[0.08] rounded-xl text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-amber-500/60 transition-colors"
          />
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-2 w-full sm:w-auto flex-1">
          <select
            aria-label="Filter by role"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="flex-1 h-10 pl-3 pr-8 bg-[#0d0d14] border border-white/[0.08] rounded-xl text-sm text-zinc-200 focus:outline-none focus:border-amber-500/60 min-w-[120px]"
          >
            <option value="all" className="bg-[#161621]">
              All Roles
            </option>
            <option value="admin" className="bg-[#161621]">
              Admins
            </option>
            <option value="member" className="bg-[#161621]">
              Members
            </option>
          </select>
          <select
            aria-label="Filter by verification status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="flex-1 h-10 pl-3 pr-8 bg-[#0d0d14] border border-white/[0.08] rounded-xl text-sm text-zinc-200 focus:outline-none focus:border-amber-500/60 min-w-[120px]"
          >
            <option value="all" className="bg-[#161621]">
              All Status
            </option>
            <option value="verified" className="bg-[#161621]">
              Verified
            </option>
            <option value="unverified" className="bg-[#161621]">
              Unverified
            </option>
          </select>
        </div>
      </div>

      {/* Users List Container */}
      <div className="bg-[#13131b] rounded-2xl border border-white/[0.08] overflow-hidden flex flex-col min-h-[400px]">
        {/* List Header */}
        <div className="grid grid-cols-[auto_auto_1fr_auto] md:grid-cols-[auto_auto_2fr_1fr_1fr_auto] gap-4 p-3 md:p-4 border-b border-white/[0.06] bg-[#161621] text-[11px] font-bold text-zinc-400 uppercase tracking-wider">
          <div className="flex items-center justify-center">
            <input
              type="checkbox"
              aria-label="Select all users"
              onChange={handleSelectAll}
              checked={
                selectedUsers.length > 0 &&
                selectedUsers.length === filteredUsers.length
              }
              className="w-4 h-4 rounded-sm accent-amber-500 cursor-pointer"
            />
          </div>
          <span className="w-12">Avatar</span>
          <span>User</span>
          <span className="hidden md:block">Role</span>
          <span className="hidden md:block">Joined</span>
          <span className="text-right">Actions</span>
        </div>

        {/* List Content */}
        <div className="p-2.5 flex flex-col gap-2">
          {isLoading ? (
            // Loading Skeletons
            [...Array(5)].map((_, i) => (
              <div
                key={i}
                className="h-16 w-full animate-pulse bg-white/[0.04] rounded-xl"
              />
            ))
          ) : filteredUsers.length > 0 ? (
            <AnimatePresence mode="popLayout">
              {filteredUsers.map((user, i) => (
                <DashboardUserCard
                  key={user._id}
                  data={user}
                  index={i}
                  currentUserId={currentUser?._id}
                  onUpdateRole={(args) => updateRoleMutation.mutateAsync(args)}
                  onDelete={(id) => deleteUserMutation.mutateAsync(id)}
                  isSelected={selectedUsers.includes(user._id)}
                  onSelect={handleSelectUser}
                />
              ))}
            </AnimatePresence>
          ) : (
            <div className="flex flex-col items-center justify-center py-20 text-zinc-500 gap-3">
              <div className="w-14 h-14 rounded-full bg-white/[0.04] border border-white/[0.06] flex items-center justify-center">
                <span className="material-symbols-outlined text-3xl text-zinc-500">
                  search_off
                </span>
              </div>
              <p className="text-sm">No users found matching your filters.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
