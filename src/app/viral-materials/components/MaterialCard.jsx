"use client"

import { Play, Check, Star, X, AlertTriangle, Sparkles } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"

const MATCH_STYLE = {
  exact: {
    bg: "rgba(217, 53, 63, 0.90)",
    color: "#FFFFFF",
  },
  related: {
    bg: "rgba(14, 165, 233, 0.88)",
    color: "#FFFFFF",
  },
  creative: {
    bg: "rgba(124, 58, 237, 0.88)",
    color: "#FFFFFF",
  },
}

function CoverVisualArt({ visualType, accent }) {
  if (visualType === "krill_experiment") {
    return (
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-85">
        <div className="flex items-end gap-4">
          <div className="w-11 h-24 rounded-b-xl rounded-t-sm border border-white/40 bg-white/10 backdrop-blur-[2px] relative overflow-hidden">
            <div className="absolute bottom-0 inset-x-0 h-14 bg-sky-200/35" />
            <div className="absolute bottom-14 inset-x-0 h-2.5 bg-amber-300/80" />
          </div>
          <div className="w-11 h-24 rounded-b-xl rounded-t-sm border border-white/55 bg-white/15 backdrop-blur-[2px] relative overflow-hidden shadow-lg">
            <div className="absolute bottom-0 inset-x-0 h-16 bg-rose-400/75" />
            <div className="absolute bottom-4 left-2 w-2 h-2 rounded-full bg-white/60" />
            <div className="absolute bottom-9 right-2.5 w-1.5 h-1.5 rounded-full bg-white/50" />
          </div>
        </div>
      </div>
    )
  }

  if (visualType === "krill_capsule") {
    return (
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-85">
        <div className="relative flex items-center justify-center">
          <div className="w-24 h-24 rounded-full border border-white/25 bg-white/10 backdrop-blur-[2px]" />
          <div className="absolute w-12 h-7 rounded-full bg-gradient-to-r from-red-500 to-rose-300 rotate-[-25deg] shadow-xl border border-white/40" />
          <div className="absolute translate-y-8 w-3.5 h-3.5 rounded-full bg-red-400/90 shadow-md" />
        </div>
      </div>
    )
  }

  if (visualType === "krill_chart" || visualType === "krill_guide") {
    return (
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-80">
        <div className="w-32 rounded-xl border border-white/25 bg-white/10 backdrop-blur-[2px] p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="h-2 w-10 rounded-full bg-white/50" />
            <span className="h-2 w-6 rounded-full bg-emerald-300/80" />
          </div>
          <div className="h-2 w-full rounded-full bg-white/20 overflow-hidden">
            <div className="h-full w-4/5 rounded-full bg-white/75" />
          </div>
          <div className="h-2 w-full rounded-full bg-white/20 overflow-hidden">
            <div className="h-full w-3/5 rounded-full bg-sky-300/75" />
          </div>
          <div className="h-2 w-2/3 rounded-full bg-white/30" />
        </div>
      </div>
    )
  }

  return (
    <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-85">
      <div className="relative flex items-center justify-center">
        <div
          className="w-28 h-28 rounded-full blur-xl opacity-35"
          style={{ backgroundColor: accent || "#FFFFFF" }}
        />
        <div className="absolute w-20 h-20 rounded-2xl border border-white/30 bg-white/12 backdrop-blur-[2px] rotate-12" />
        <div className="absolute w-14 h-14 rounded-full border border-white/45 bg-white/15 backdrop-blur-[2px] -translate-x-4 translate-y-2" />
      </div>
    </div>
  )
}

export default function MaterialCard({
  material,
  actionState,
  isCrossCategoryTab,
  isUnassignedRole = false,
  onOpenDetail,
  onQuickAction,
}) {
  const status = actionState?.status || "unprocessed"
  const matchCfg = MATCH_STYLE[material.matchType] || MATCH_STYLE.exact
  const showFeaturedBadge = material.grade === "featured" && !material.riskTag
  const showRiskBadge = Boolean(material.riskTag)
  const isAbandoned = status === "abandoned" && !isCrossCategoryTab

  return (
    <article
      className={cn(
        "group rounded-xl border bg-[var(--bg-card)] overflow-hidden transition-all duration-200 flex flex-col",
        status === "selected"
          ? "border-[var(--brand-primary-border)] shadow-[var(--shadow-card-soft)]"
          : "border-[var(--border-base)] hover:border-[var(--gray-300)] hover:shadow-[var(--shadow-card-hover)]",
        isAbandoned ? "opacity-65" : "hover:-translate-y-0.5"
      )}
    >
      {/* 9:16 竖版视觉封面 */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => onOpenDetail(material)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault()
            onOpenDetail(material)
          }
        }}
        className="relative w-full aspect-[9/16] overflow-hidden cursor-pointer select-none"
        style={{ background: material.coverTheme?.gradient }}
      >
        <div className="absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-black/45 to-transparent pointer-events-none" />
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/65 via-black/20 to-transparent pointer-events-none" />

        <CoverVisualArt
          visualType={material.coverTheme?.visualType}
          accent={material.coverTheme?.accent}
        />

        {/* 左上：[精准 / 关联 / 创意] */}
        <span
          className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md text-xs font-medium backdrop-blur-sm"
          style={{ backgroundColor: matchCfg.bg, color: matchCfg.color }}
        >
          {material.matchLabel}
        </span>

        {/* 右上：[达多多 / 即创] */}
        <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md text-xs font-medium text-white/95 bg-black/45 backdrop-blur-sm border border-white/15">
          {material.sourceLabel}
        </span>

        {/* 左下：仅「重点推荐」或「风控标」 */}
        {showRiskBadge ? (
          <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-amber-500/95 text-white shadow-sm">
            <AlertTriangle size={12} />
            {material.riskTag}
          </span>
        ) : showFeaturedBadge ? (
          <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-[var(--brand-primary)] text-white shadow-sm">
            <Sparkles size={12} />
            重点推荐
          </span>
        ) : null}

        {/* 右下：时长 */}
        <span className="absolute bottom-2.5 right-2.5 px-1.5 py-0.5 rounded-md text-xs font-mono font-medium text-white bg-black/55 backdrop-blur-sm">
          {material.durationText}
        </span>

        {/* 悬停播放按钮 */}
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 bg-black/15">
          <div className="w-12 h-12 rounded-full bg-white/95 text-[var(--text-title)] flex items-center justify-center shadow-lg scale-95 group-hover:scale-100 transition-transform">
            <Play size={20} className="ml-0.5 fill-current" />
          </div>
        </div>
      </div>

      {/* 极简 3 行信息区 */}
      <div className="p-3.5 flex flex-col gap-2.5">
        {/* 第 1 行：标题（最多 2 行省略） */}
        <h3
          onClick={() => onOpenDetail(material)}
          className="text-sm font-medium leading-[1.45] text-[var(--text-title)] line-clamp-2 min-h-[40px] cursor-pointer hover:text-[var(--brand-primary)] transition-colors"
          title={material.title}
        >
          {material.title}
        </h3>

        {/* 第 2 行：仅 2 个最核心硬指标 */}
        <div
          className="text-xs font-medium text-[var(--text-secondary)] truncate"
          title={material.cardMetricsText}
        >
          {material.cardMetricsText}
        </div>

        {/* 团队已弃用溯源提示（仅在筛选「已放弃」时展示，支持同组撤回） */}
        {isAbandoned && (
          <div
            className="rounded-md bg-[var(--gray-50)] border border-[var(--border-light)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)] truncate"
            title={`${actionState?.operatorName || "本团队"} 弃用：${actionState?.abandonReason || "快捷标记放弃"}`}
          >
            {actionState?.operatorName || "本团队"} 弃用 · {actionState?.abandonReason || "快捷标记放弃"}
          </div>
        )}

        {/* 第 3 行：标准 Button 快捷操作（无归属仅收藏；跨品类仅借鉴与收藏，不放弃） */}
        <div className="pt-0.5 flex items-center gap-1.5">
          {!isUnassignedRole && (
            <Button
              type="button"
              size="sm"
              variant={status === "selected" ? "default" : "outline"}
              onClick={(e) => {
                e.stopPropagation()
                onQuickAction(material, "selected", isCrossCategoryTab)
              }}
              className="flex-1 shadow-none"
            >
              <Check size={13} strokeWidth={2.5} />
              {status === "selected"
                ? isCrossCategoryTab
                  ? "已借鉴"
                  : "已选用"
                : isCrossCategoryTab
                ? "借鉴"
                : "选用"}
            </Button>
          )}

          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={(e) => {
              e.stopPropagation()
              onQuickAction(material, "favorited", isCrossCategoryTab)
            }}
            className={cn(
              "flex-1 shadow-none",
              status === "favorited" &&
                "border-amber-300 bg-[var(--warning-bg)] text-amber-700 hover:bg-amber-100/80 hover:border-amber-400"
            )}
          >
            <Star size={13} className={status === "favorited" ? "fill-current" : ""} />
            {status === "favorited"
              ? "已收藏"
              : isUnassignedRole
              ? "收藏至我的选片"
              : "收藏"}
          </Button>

          {!isCrossCategoryTab && !isUnassignedRole && (
            <Button
              type="button"
              size="sm"
              variant={status === "abandoned" ? "ghost" : "outline"}
              onClick={(e) => {
                e.stopPropagation()
                onQuickAction(material, "abandoned", false)
              }}
              title={status === "abandoned" ? "点击撤回放弃，恢复到团队待处理池" : "放弃此条素材（同团队生效）"}
              className={cn(
                "px-2.5 shadow-none",
                status === "abandoned"
                  ? "bg-[var(--gray-100)] text-[var(--text-title)] hover:bg-[var(--gray-200)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--danger)] hover:border-[var(--danger)]/40 hover:bg-[var(--danger-bg)]"
              )}
            >
              <X size={13} />
              {status === "abandoned" ? "撤回" : "弃"}
            </Button>
          )}
        </div>
      </div>
    </article>
  )
}
