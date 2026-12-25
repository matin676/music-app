import { useMemo } from "react";
import { motion } from "framer-motion";
import { Skeleton } from "@/modules/shared";

const alignClass = (align = "left") => {
  if (align === "right") return "text-right justify-end";
  if (align === "center") return "text-center justify-center";
  return "text-left justify-start";
};

/**
 * AdminDataGrid - Unified modern studio data surface.
 *
 * Enforces one shared `grid-template-columns` contract across the sticky header,
 * live rows, and loading skeletons on md+ viewports, while rendering compact
 * responsive cards on mobile (< md) with zero horizontal page overflow.
 */
const AdminDataGrid = ({
  columns = [],
  rows = [],
  getRowId = (row) => row?._id,
  isLoading = false,
  skeletonCount = 6,

  // Toolbar & Filters
  searchValue = "",
  onSearchChange,
  searchPlaceholder = "Search...",
  searchAriaLabel = "Search records",
  filtersSlot = null,
  toolbarActionsSlot = null,

  // Selection & Bulk Actions
  selectable = false,
  selectedIds = [],
  onToggleRow,
  onToggleAll,
  bulkActionLabel = "Delete",
  onBulkAction,
  onClearSelection,

  // Sorting
  sortKey = "",
  sortDir = "asc",
  onSortChange,

  // Row Interactions & Mobile
  onRowClick,
  isRowSelected,
  renderMobileRow,

  // Pagination
  pagination = null, // { page, totalPages, totalItems, pageSize, itemLabel, onPageChange }

  // Empty State
  emptyIcon = "search_off",
  emptyTitle = "No records found",
  emptySubtitle = "Try adjusting your search or filter criteria.",
  emptyActionSlot = null,
}) => {
  const gridTemplateColumns = useMemo(() => {
    const colWidths = columns.map((c) => c.width || "minmax(0, 1fr)");
    return selectable
      ? ["2.25rem", ...colWidths].join(" ")
      : colWidths.join(" ");
  }, [columns, selectable]);

  const allChecked =
    selectable && rows.length > 0 && selectedIds.length === rows.length;
  const someChecked =
    selectable && selectedIds.length > 0 && selectedIds.length < rows.length;

  const pageNumbers = useMemo(() => {
    if (!pagination || pagination.totalPages <= 1) return [];
    const { page, totalPages } = pagination;
    const count = Math.min(5, totalPages);
    return Array.from({ length: count }, (_, i) => {
      let p = i + 1;
      if (totalPages > 5 && page > 3) {
        p = page - 2 + i;
        if (p > totalPages) p = totalPages - (4 - i);
      }
      return p;
    });
  }, [pagination]);

  return (
    <div className="w-full min-w-0 flex flex-col gap-4">
      {/* Unified Search / Filter / Bulk Toolbar */}
      {(onSearchChange ||
        filtersSlot ||
        toolbarActionsSlot ||
        selectedIds.length > 0) && (
        <div className="flex flex-col lg:flex-row gap-3 justify-between lg:items-center bg-surface-low p-4 rounded-2xl border border-white/8 min-w-0">
          {onSearchChange && (
            <div className="relative w-full lg:w-88 group shrink-0">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[19px] text-zinc-500 group-focus-within:text-teal-400 transition-colors pointer-events-none">
                search
              </span>
              <input
                type="text"
                aria-label={searchAriaLabel}
                placeholder={searchPlaceholder}
                value={searchValue}
                onChange={(e) => onSearchChange(e.target.value)}
                className="w-full h-10 pl-10 pr-9 bg-surface-card border border-white/8 rounded-xl text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-teal-500/60 transition-colors"
              />
              {searchValue && (
                <button
                  type="button"
                  onClick={() => onSearchChange("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full text-zinc-400 hover:text-white hover:bg-white/10 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[15px]">
                    close
                  </span>
                </button>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto lg:justify-end min-w-0">
            {selectedIds.length > 0 ? (
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-mono tabular-nums font-semibold text-teal-300 bg-teal-500/12 border border-teal-500/25 px-3 py-1.5 rounded-xl whitespace-nowrap">
                  {selectedIds.length} selected
                </span>
                {onClearSelection && (
                  <button
                    type="button"
                    onClick={onClearSelection}
                    className="h-9 px-3 rounded-xl text-xs font-semibold text-zinc-300 hover:text-white bg-surface-card hover:bg-surface-high border border-white/8 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Clear
                  </button>
                )}
                {onBulkAction && (
                  <motion.button
                    type="button"
                    initial={{ scale: 0.94, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    onClick={onBulkAction}
                    className="h-9 px-3.5 rounded-xl bg-red-500/15 hover:bg-red-500 text-red-400 hover:text-white border border-red-500/30 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span className="material-symbols-outlined text-[17px]">
                      delete
                    </span>
                    {bulkActionLabel} ({selectedIds.length})
                  </motion.button>
                )}
              </div>
            ) : (
              <>
                {filtersSlot}
                {toolbarActionsSlot}
              </>
            )}
          </div>
        </div>
      )}

      {/* Data Grid Surface */}
      <div className="bg-surface-low rounded-2xl border border-white/8 flex flex-col min-w-0 overflow-hidden">
        {/* Desktop / Tablet Sticky Header + Aligned Grid */}
        <div className="hidden md:block overflow-x-auto custom-scrollbar">
          <div className="min-w-full">
            <div
              style={{ gridTemplateColumns }}
              className="sticky top-0 z-20 grid items-center gap-3.5 px-4 py-3 border-b border-white/8 bg-surface-card/95 backdrop-blur-xl text-[11px] font-bold text-zinc-400 uppercase tracking-wider whitespace-nowrap"
            >
              {selectable && (
                <div className="flex items-center justify-center">
                  <input
                    type="checkbox"
                    aria-label="Select all rows"
                    checked={allChecked}
                    ref={(el) => {
                      if (el) el.indeterminate = someChecked;
                    }}
                    onChange={(e) => onToggleAll?.(e.target.checked)}
                    className="w-4 h-4 rounded-sm accent-teal-500 cursor-pointer"
                  />
                </div>
              )}

              {columns.map((col) => {
                const activeSort = col.sortable && sortKey === col.key;
                const justify = alignClass(col.align);

                if (col.sortable && onSortChange) {
                  return (
                    <button
                      key={col.key}
                      type="button"
                      onClick={() => onSortChange(col.key)}
                      className={`flex items-center gap-1 min-w-0 hover:text-white transition-colors cursor-pointer uppercase tracking-wider ${justify} ${
                        activeSort ? "text-teal-400" : ""
                      }`}
                    >
                      <span className="truncate">{col.label}</span>
                      <span className="material-symbols-outlined text-[14px] shrink-0">
                        {activeSort
                          ? sortDir === "asc"
                            ? "arrow_upward"
                            : "arrow_downward"
                          : "unfold_more"}
                      </span>
                    </button>
                  );
                }

                return (
                  <div
                    key={col.key}
                    className={`flex items-center min-w-0 ${justify}`}
                  >
                    <span className="truncate">{col.label}</span>
                  </div>
                );
              })}
            </div>

            {/* Body Rows */}
            <div className="divide-y divide-white/5">
              {isLoading ? (
                [...Array(skeletonCount)].map((_, rowIdx) => (
                  <div
                    key={rowIdx}
                    style={{ gridTemplateColumns }}
                    className="grid items-center gap-3.5 px-4 py-3.5"
                  >
                    {selectable && (
                      <div className="flex justify-center">
                        <Skeleton variant="rect" className="w-4 h-4 rounded" />
                      </div>
                    )}
                    {columns.map((col) => (
                      <div
                        key={col.key}
                        className={`flex items-center min-w-0 ${alignClass(col.align)}`}
                      >
                        {col.skeleton ? (
                          col.skeleton()
                        ) : (
                          <Skeleton variant="text" className="w-3/4 h-4" />
                        )}
                      </div>
                    ))}
                  </div>
                ))
              ) : rows.length > 0 ? (
                rows.map((row, idx) => {
                  const rowId = getRowId(row, idx);
                  const selected = isRowSelected
                    ? isRowSelected(row)
                    : selectedIds.includes(rowId);

                  return (
                    <div
                      key={rowId ?? idx}
                      style={{ gridTemplateColumns }}
                      onClick={
                        onRowClick ? () => onRowClick(row, idx) : undefined
                      }
                      className={`group grid items-center gap-3.5 px-4 py-3 transition-colors ${
                        onRowClick ? "cursor-pointer" : ""
                      } ${
                        selected
                          ? "bg-teal-500/10 hover:bg-teal-500/14"
                          : "hover:bg-surface-card/75"
                      }`}
                    >
                      {selectable && (
                        <div
                          className="flex items-center justify-center"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <input
                            type="checkbox"
                            aria-label={`Select row ${idx + 1}`}
                            checked={selected}
                            onChange={() => onToggleRow?.(rowId)}
                            className="w-4 h-4 rounded-sm accent-teal-500 cursor-pointer"
                          />
                        </div>
                      )}

                      {columns.map((col) => (
                        <div
                          key={col.key}
                          className={`flex items-center min-w-0 ${alignClass(col.align)} ${
                            col.cellClassName || ""
                          }`}
                        >
                          {col.render(row, idx)}
                        </div>
                      ))}
                    </div>
                  );
                })
              ) : (
                <div className="py-16 px-4 flex flex-col items-center justify-center text-center gap-2.5">
                  <div className="w-12 h-12 rounded-full bg-surface-card border border-white/8 flex items-center justify-center text-zinc-500">
                    <span className="material-symbols-outlined text-2xl">
                      {emptyIcon}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-white">{emptyTitle}</p>
                  <p className="text-xs text-zinc-400 max-w-sm">
                    {emptySubtitle}
                  </p>
                  {emptyActionSlot && (
                    <div className="pt-1">{emptyActionSlot}</div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Mobile Stacked Card List (< md) */}
        <div className="md:hidden divide-y divide-white/6">
          {isLoading ? (
            [...Array(Math.min(skeletonCount, 5))].map((_, i) => (
              <div key={i} className="p-3.5 flex items-center gap-3">
                <Skeleton
                  variant="rect"
                  className="w-11 h-11 rounded-xl shrink-0"
                />
                <div className="flex-1 space-y-2 min-w-0">
                  <Skeleton variant="text" className="w-2/3 h-4" />
                  <Skeleton variant="text" className="w-1/2 h-3" />
                </div>
                <Skeleton
                  variant="rect"
                  className="w-16 h-8 rounded-lg shrink-0"
                />
              </div>
            ))
          ) : rows.length > 0 ? (
            rows.map((row, idx) => {
              const rowId = getRowId(row, idx);
              const selected = isRowSelected
                ? isRowSelected(row)
                : selectedIds.includes(rowId);

              if (renderMobileRow) {
                return (
                  <div
                    key={rowId ?? idx}
                    className={`p-3 transition-colors ${
                      selected ? "bg-teal-500/10" : ""
                    }`}
                  >
                    {renderMobileRow(row, idx, {
                      selected,
                      onToggle: () => onToggleRow?.(rowId),
                    })}
                  </div>
                );
              }

              return (
                <div
                  key={rowId ?? idx}
                  className={`p-3.5 flex items-center justify-between gap-3 ${
                    selected ? "bg-teal-500/10" : ""
                  }`}
                >
                  {columns[0]?.render(row, idx)}
                  {columns[columns.length - 1]?.render(row, idx)}
                </div>
              );
            })
          ) : (
            <div className="py-14 px-4 flex flex-col items-center justify-center text-center gap-2">
              <span className="material-symbols-outlined text-3xl text-zinc-500">
                {emptyIcon}
              </span>
              <p className="text-sm font-bold text-white">{emptyTitle}</p>
              <p className="text-xs text-zinc-400">{emptySubtitle}</p>
              {emptyActionSlot && <div className="pt-1">{emptyActionSlot}</div>}
            </div>
          )}
        </div>

        {/* Pagination Footer */}
        {!isLoading && pagination && pagination.totalItems > 0 && (
          <div className="px-4 py-3 border-t border-white/8 flex flex-wrap items-center justify-between gap-3 bg-surface-card/45">
            <p className="text-xs font-mono tabular-nums text-zinc-400">
              Showing{" "}
              <span className="text-white font-bold">
                {(pagination.page - 1) * pagination.pageSize + 1}
              </span>{" "}
              to{" "}
              <span className="text-white font-bold">
                {Math.min(
                  pagination.page * pagination.pageSize,
                  pagination.totalItems,
                )}
              </span>{" "}
              of{" "}
              <span className="text-white font-bold">
                {pagination.totalItems}
              </span>{" "}
              {pagination.itemLabel || "items"}
            </p>

            {pagination.totalPages > 1 && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Previous page"
                  onClick={() =>
                    pagination.onPageChange(Math.max(1, pagination.page - 1))
                  }
                  disabled={pagination.page === 1}
                  className="w-8 h-8 rounded-lg bg-surface-high hover:bg-white/10 text-zinc-300 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center transition-colors cursor-pointer"
                >
                  <span className="material-symbols-outlined text-sm">
                    chevron_left
                  </span>
                </button>

                {pageNumbers.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => pagination.onPageChange(p)}
                    className={`w-8 h-8 rounded-lg text-xs font-mono tabular-nums font-bold transition-colors cursor-pointer ${
                      pagination.page === p
                        ? "bg-teal-500 text-black"
                        : "bg-surface-high text-zinc-400 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    {p}
                  </button>
                ))}

                <button
                  type="button"
                  aria-label="Next page"
                  onClick={() =>
                    pagination.onPageChange(
                      Math.min(pagination.totalPages, pagination.page + 1),
                    )
                  }
                  disabled={pagination.page >= pagination.totalPages}
                  className="w-8 h-8 rounded-lg bg-surface-high hover:bg-white/10 text-zinc-300 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center transition-colors cursor-pointer"
                >
                  <span className="material-symbols-outlined text-sm">
                    chevron_right
                  </span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminDataGrid;
