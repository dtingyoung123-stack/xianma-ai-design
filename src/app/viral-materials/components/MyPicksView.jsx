"use client"

import { useMemo, useState } from "react"
import {
  BookmarkCheck,
  Check,
  Copy,
  Download,
  Layers,
  Play,
  Sparkles,
  Star,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { GOLDEN_HOOKS, STORYBOARD_TEMPLATES } from "../data/mockCreativeLibrary"

const PICK_TABS = [
  { id: "selected", label: "团队已选用清单" },
  { id: "favorited", label: "个人收藏素材" },
  { id: "creative", label: "收藏的钩子与模板" },
]

export default function MyPicksView({
  currentRole,
  allMaterials,
  actionMap,
  savedCreativeIds,
  onOpenMaterial,
  onQuickAction,
  onShowToast,
}) {
  const [activeTab, setActiveTab] = useState("selected")

  const selectedItems = useMemo(
    () =>
      allMaterials
        .filter((m) => actionMap[m.id]?.status === "selected")
        .map((m) => ({ material: m, action: actionMap[m.id] })),
    [allMaterials, actionMap]
  )

  const favoritedItems = useMemo(
    () =>
      allMaterials
        .filter((m) => actionMap[m.id]?.status === "favorited")
        .map((m) => ({ material: m, action: actionMap[m.id] })),
    [allMaterials, actionMap]
  )

  const savedCreatives = useMemo(() => {
    const hooks = GOLDEN_HOOKS.filter((h) => savedCreativeIds.has(h.id)).map((h) => ({
      id: h.id,
      kind: "黄金 3 秒钩子",
      title: h.formulaText,
      sub: `${h.categoryLabel} · ${h.hookTypeLabel} · 画面：${h.visualAction}`,
      copyText: `【${h.hookTypeLabel}钩子】\n口播：${h.formulaText}\n画面：${h.visualAction}`,
    }))
    const templates = STORYBOARD_TEMPLATES.filter((t) => savedCreativeIds.has(t.id)).map((t) => ({
      id: t.id,
      kind: "可复刻分镜模板",
      title: t.name,
      sub: `${t.categoryLabel} · ${t.durationLabel} · ${t.bestPerformanceText}`,
      copyText: `【分镜模板】${t.name}\n核心爆点：${(t.coreViralElements || []).join(" / ")}`,
    }))
    return [...hooks, ...templates]
  }, [savedCreativeIds])

  const counts = {
    selected: selectedItems.length,
    favorited: favoritedItems.length,
    creative: savedCreatives.length,
  }

  const handleCopyHandover = () => {
    if (selectedItems.length === 0) {
      onShowToast("当前还没有已选用素材，先去「爆款发现」挑选吧", "info")
      return
    }
    const text = [
      `【${currentRole.teamName} · 本周选片交接清单（共 ${selectedItems.length} 条）】`,
      ...selectedItems.map(
        ({ material, action }, idx) =>
          `${idx + 1}. ${material.title}（${material.sourceLabel} · ${material.cardMetricsText}${
            action.isCrossCategory ? " · 跨品类借鉴" : ""
          }）\n   备注：${action.note || "待编导按分镜结构翻拍"}`
      ),
    ].join("\n")
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {})
    }
    onShowToast(`已复制 ${selectedItems.length} 条已选用交接清单，可直接发编导/剪辑群`, "success")
  }

  const handleExportExcel = () => {
    onShowToast(`已生成「${currentRole.teamName}_已选用爆款清单.xlsx」（模拟导出 ${selectedItems.length} 条）`, "success")
  }

  return (
    <div className="p-6 space-y-4 max-w-[1440px] w-full mx-auto">
      {/* 顶部 Tab + 交接导出按钮 */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center p-1 rounded-lg border border-[var(--border-base)] bg-[var(--bg-card)]">
          {PICK_TABS.map((tab) => {
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "h-8 px-3.5 rounded-md text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer",
                  isActive
                    ? "bg-[var(--brand-primary)] text-white"
                    : "text-[var(--text-body)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-title)]"
                )}
              >
                <span>{tab.label}</span>
                <span
                  className={cn(
                    "px-1.5 py-0.5 rounded-full text-xs font-mono leading-none",
                    isActive
                      ? "bg-white/20 text-white"
                      : "bg-[var(--gray-100)] text-[var(--text-secondary)]"
                  )}
                >
                  {counts[tab.id]}
                </span>
              </button>
            )
          })}
        </div>

        {activeTab === "selected" && (
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleCopyHandover}
              className="shadow-none"
            >
              <Copy size={14} />
              复制编导交接说明
            </Button>
            <Button type="button" size="sm" onClick={handleExportExcel}>
              <Download size={14} />
              导出已选用 Excel
            </Button>
          </div>
        )}
      </div>

      {/* Tab 1 & Tab 2：已选用 / 已收藏素材列表 */}
      {(activeTab === "selected" || activeTab === "favorited") && (
        (() => {
          const list = activeTab === "selected" ? selectedItems : favoritedItems
          if (list.length === 0) {
            return (
              <div className="rounded-xl border border-dashed border-[var(--border-base)] bg-[var(--bg-card)] py-16 px-6 text-center">
                <BookmarkCheck size={28} className="mx-auto text-[var(--text-disabled)] mb-2" />
                <p className="text-sm font-medium text-[var(--text-title)]">
                  {activeTab === "selected" ? "当前视角暂无已选用素材" : "个人收藏夹暂为空"}
                </p>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  在「爆款发现」卡片上点击「选用」或「收藏」，将实时同步到这里。
                </p>
              </div>
            )
          }

          return (
            <div className="space-y-3 pb-8">
              {list.map(({ material, action }) => (
                <div
                  key={material.id}
                  className="rounded-xl border border-[var(--border-base)] bg-[var(--bg-card)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-[var(--gray-300)] transition-colors"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <button
                      type="button"
                      onClick={() => onOpenMaterial(material)}
                      className="w-12 h-16 rounded-lg shrink-0 flex items-center justify-center text-white cursor-pointer"
                      style={{ background: material.coverTheme?.gradient }}
                    >
                      <Play size={16} className="fill-current ml-0.5" />
                    </button>

                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded-md text-xs font-medium bg-[var(--gray-100)] text-[var(--text-body)]">
                          {material.sourceLabel}
                        </span>
                        <span className="px-2 py-0.5 rounded-md text-xs font-medium bg-[var(--gray-100)] text-[var(--text-secondary)]">
                          {material.category}
                        </span>
                        {action.isCrossCategory && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-[var(--info-bg)] text-[var(--info)]">
                            <Sparkles size={11} />
                            跨品类借鉴
                          </span>
                        )}
                      </div>
                      <h4
                        onClick={() => onOpenMaterial(material)}
                        className="text-sm font-semibold text-[var(--text-title)] hover:text-[var(--brand-primary)] cursor-pointer truncate"
                      >
                        {material.title}
                      </h4>
                      <div className="text-xs text-[var(--text-secondary)]">
                        {material.cardMetricsText} · 时长 {material.durationText} · 登记：{action.operatorName || currentRole.shortLabel}（{action.updatedAt}）
                      </div>
                      {action.note && (
                        <div className="text-xs text-[var(--text-body)] bg-[var(--gray-50)] border border-[var(--border-light)] rounded-md px-2.5 py-1.5 mt-1">
                          借鉴/翻拍备注：{action.note}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => onOpenMaterial(material)}
                      className="shadow-none"
                    >
                      <Play size={13} />
                      看原片与分镜
                    </Button>
                    {activeTab === "favorited" ? (
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => onQuickAction(material, "selected", Boolean(action.isCrossCategory))}
                      >
                        <Check size={13} />
                        转为选用
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => onQuickAction(material, "selected", Boolean(action.isCrossCategory))}
                        className="text-[var(--text-secondary)]"
                      >
                        撤回选用
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )
        })()
      )}

      {/* Tab 3：收藏的钩子与模板 */}
      {activeTab === "creative" && (
        savedCreatives.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--border-base)] bg-[var(--bg-card)] py-16 px-6 text-center">
            <Layers size={28} className="mx-auto text-[var(--text-disabled)] mb-2" />
            <p className="text-sm font-medium text-[var(--text-title)]">
              暂无收藏的钩子或分镜模板
            </p>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              在「创意拆解库」点击星标即可收藏到这里随时复用。
            </p>
          </div>
        ) : (
          <div className="space-y-3 pb-8">
            {savedCreatives.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-[var(--border-base)] bg-[var(--bg-card)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-[var(--warning-bg)] text-amber-800">
                    <Star size={11} className="fill-current" />
                    {item.kind}
                  </span>
                  <div className="text-sm font-medium text-[var(--text-title)]">{item.title}</div>
                  <div className="text-xs text-[var(--text-secondary)]">{item.sub}</div>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    if (typeof navigator !== "undefined" && navigator.clipboard) {
                      navigator.clipboard.writeText(item.copyText).catch(() => {})
                    }
                    onShowToast("已复制收藏内容，可直接发给编导使用", "success")
                  }}
                  className="shadow-none shrink-0"
                >
                  <Copy size={13} />
                  一键复制
                </Button>
              </div>
            ))}
          </div>
        )
      )}
    </div>
  )
}
