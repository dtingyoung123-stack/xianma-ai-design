"use client"

import {
  AlertTriangle,
  Flame,
  Layers,
  Radar,
  BookmarkCheck,
  BarChart3,
  Settings2,
  CheckCircle2,
  UserCheck,
} from "lucide-react"
import { cn } from "@/lib/utils"
import ViralSelect from "./ViralSelect"

const DAILY_NAV_ITEMS = [
  { id: "discover", label: "爆款发现", icon: Flame },
  { id: "creative-library", label: "创意拆解库", icon: Layers, highlightTag: "核心" },
  { id: "tasks", label: "监测任务", icon: Radar },
  { id: "my-picks", label: "我的选片", icon: BookmarkCheck },
  { id: "review", label: "效果复盘", icon: BarChart3 },
]

export default function ViralSidebar({
  activeMenu,
  onSelectMenu,
  onOpenExceptions,
  canAccessConfig,
  myPicksCount,
  selectedCount,
  favoritedCount,
  creativeTotalCount,
  pendingExceptionCount = 0,
  roleId,
  roleOptions,
  onChangeRole,
}) {
  return (
    <aside
      className="w-[240px] h-full shrink-0 bg-white border-r flex flex-col justify-between overflow-y-auto select-none"
      style={{ borderColor: "var(--border-base)" }}
    >
      <div className="py-4 px-3">
        {/* 模块头部标识 + 全模块统一演示视角切换 */}
        <div
          className="px-3 py-2.5 mb-5 rounded-lg border space-y-2.5"
          style={{
            backgroundColor: "var(--gray-25)",
            borderColor: "var(--border-light)",
          }}
        >
          <div className="flex items-center gap-2.5">
            <div
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
              style={{
                backgroundColor: "var(--brand-primary-soft)",
                color: "var(--brand-primary)",
              }}
            >
              <Flame size={18} strokeWidth={2.2} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-semibold tracking-tight text-[var(--text-title)] truncate">
                  爆款中心
                </span>
                <span className="rounded-full px-1.5 py-0.5 text-[11px] font-medium leading-none bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]">
                  V1.0
                </span>
              </div>
              <p className="text-xs text-[var(--text-secondary)] truncate">
                选片与创意拆解工作台
              </p>
            </div>
          </div>

          {roleOptions && onChangeRole && (
            <div className="pt-2 border-t border-[var(--border-light)] space-y-1">
              <span className="block text-[11px] font-medium text-[var(--text-secondary)]">
                演示视角（全模块统一）
              </span>
              <ViralSelect
                size="sm"
                ariaLabel="切换演示视角角色"
                icon={UserCheck}
                value={roleId}
                options={roleOptions}
                onChange={onChangeRole}
                className="w-full bg-white"
                contentClassName="min-w-[216px]"
              />
            </div>
          )}
        </div>

        {/* 运营日常分组（5 个核心菜单） */}
        <div className="mb-2 px-3">
          <span className="text-xs font-medium text-[var(--text-disabled)]">
            运营日常
          </span>
        </div>
        <nav className="space-y-1">
          {DAILY_NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const isActive = activeMenu === item.id
            const showPicksBadge = item.id === "my-picks" && myPicksCount > 0
            const showCreativeBadge =
              item.id === "creative-library" && typeof creativeTotalCount === "number"
            const showExceptionBadge = item.id === "tasks" && pendingExceptionCount > 0

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectMenu(item.id)}
                className={cn(
                  "w-full h-10 px-3 rounded-lg flex items-center gap-2.5 text-sm font-medium transition-colors cursor-pointer",
                  isActive
                    ? "bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]"
                    : "text-[var(--text-body)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-title)]"
                )}
              >
                <Icon
                  size={18}
                  className={cn(
                    "shrink-0",
                    isActive ? "text-[var(--brand-primary)]" : "text-[var(--text-secondary)]"
                  )}
                />
                <span className="flex-1 text-left truncate">{item.label}</span>

                {showCreativeBadge && (
                  <span
                    className={cn(
                      "inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-xs font-medium",
                      isActive
                        ? "bg-[var(--brand-primary)] text-white"
                        : "bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]"
                    )}
                    title="已沉淀钩子 + 高频选题 + 分镜模板总数"
                  >
                    {creativeTotalCount}
                  </span>
                )}

                {showExceptionBadge && (
                  <span
                    className={cn(
                      "inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-xs font-semibold",
                      isActive
                        ? "bg-amber-600 text-white"
                        : "bg-[var(--warning-bg)] text-amber-700 border border-amber-300/70"
                    )}
                    title={`当前有 ${pendingExceptionCount} 条待处理巡检异常`}
                  >
                    {pendingExceptionCount}
                  </span>
                )}

                {showPicksBadge && (
                  <span
                    className={cn(
                      "inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-xs font-medium",
                      isActive
                        ? "bg-[var(--brand-primary)] text-white"
                        : "bg-[var(--gray-100)] text-[var(--text-secondary)]"
                    )}
                    title={`已选用 ${selectedCount} · 已收藏 ${favoritedCount}`}
                  >
                    {myPicksCount}
                  </span>
                )}
              </button>
            )
          })}
        </nav>

        {/* 平台配置分组：仅「平台管理员」角色可见 */}
        {canAccessConfig && (
          <div className="mt-6 pt-4 border-t" style={{ borderColor: "var(--border-light)" }}>
            <div className="mb-2 px-3">
              <span className="text-xs font-medium text-[var(--text-disabled)]">
                平台配置
              </span>
            </div>
            <button
              type="button"
              onClick={() => onSelectMenu("config")}
              className={cn(
                "w-full h-10 px-3 rounded-lg flex items-center gap-2.5 text-sm font-medium transition-colors cursor-pointer",
                activeMenu === "config"
                  ? "bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]"
                  : "text-[var(--text-body)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-title)]"
              )}
            >
              <Settings2
                size={18}
                className={cn(
                  "shrink-0",
                  activeMenu === "config"
                    ? "text-[var(--brand-primary)]"
                    : "text-[var(--text-secondary)]"
                )}
              />
              <span className="flex-1 text-left truncate">系统配置</span>
              <span className="rounded-full px-2 py-0.5 text-[11px] font-medium bg-[var(--gray-100)] text-[var(--text-secondary)]">
                管理
              </span>
            </button>
          </div>
        )}
      </div>

      {/* 底部轻巡检状态（有未处理异常时变琥珀黄，点击直达异常补跑；0 异常自动恢复绿色） */}
      <div className="p-3 border-t" style={{ borderColor: "var(--border-light)" }}>
        {pendingExceptionCount > 0 ? (
          <button
            type="button"
            onClick={() => onOpenExceptions?.()}
            className="w-full text-left rounded-lg border border-amber-300/80 bg-[var(--warning-bg)] p-3 text-xs leading-relaxed text-amber-900 hover:bg-amber-100/80 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-1.5 font-semibold text-amber-800">
              <AlertTriangle size={14} className="text-amber-600 shrink-0" />
              <span>今日有 {pendingExceptionCount} 条异常待处理</span>
            </div>
            <p className="mt-1 text-amber-800/90">
              06:00 巡检发现失败项 · 点击前往补跑 →
            </p>
          </button>
        ) : (
          <div className="rounded-lg bg-[var(--gray-50)] p-3 text-xs leading-relaxed text-[var(--text-secondary)]">
            <div className="flex items-center gap-1.5 font-medium text-[var(--text-title)]">
              <CheckCircle2 size={14} className="text-[var(--success)] shrink-0" />
              <span>今日巡检与拆解已就绪</span>
            </div>
            <p className="mt-1">06:00 自动清洗、去重与拆解入库完成</p>
          </div>
        )}
      </div>
    </aside>
  )
}
