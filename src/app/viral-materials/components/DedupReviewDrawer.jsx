"use client"

import { useEffect, useState } from "react"
import { X, GitCompare, CheckCircle2, Link2, Sparkles, Clock } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"

export default function DedupReviewDrawer({
  isOpen,
  groups,
  onClose,
  onDecideGroup,
}) {
  const [selectedGroupId, setSelectedGroupId] = useState(groups[0]?.id || null)

  // ESC 关闭
  useEffect(() => {
    if (!isOpen) return undefined
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  const activeGroup =
    groups.find((g) => g.id === selectedGroupId) || groups[0] || null

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="absolute inset-0 bg-black/30 backdrop-blur-[1px]"
        onClick={onClose}
      />

      <div className="relative z-10 w-full max-w-[860px] h-full flex flex-col bg-[var(--bg-card)] shadow-2xl border-l border-[var(--border-base)]">
        {/* 头部 */}
        <header className="h-14 px-5 border-b border-[var(--border-base)] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-[var(--warning-bg)] text-amber-700">
              <GitCompare size={16} />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[var(--text-title)]">
                疑似同源待复核（左右对照 · 保护换前 3 秒钩子）
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                当前待裁决 {groups.length} 组 · 全部处理完后顶部提醒条将自动隐藏
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={onClose}
            aria-label="关闭对照抽屉"
            className="text-[var(--text-secondary)]"
          >
            <X size={18} />
          </Button>
        </header>

        {/* 内容区 */}
        {groups.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-10 text-center">
            <div className="w-14 h-14 rounded-xl flex items-center justify-center mb-4 bg-[var(--success-bg)] text-[var(--success)]">
              <CheckCircle2 size={28} />
            </div>
            <h3 className="text-base font-semibold text-[var(--text-title)]">
              全部疑似同源已处理完毕
            </h3>
            <p className="mt-1.5 text-sm max-w-sm text-[var(--text-secondary)]">
              所有灰区对照均已裁决入库或归并，顶部提醒条已自动隐藏不占位。
            </p>
            <Button type="button" onClick={onClose} className="mt-5">
              返回爆款发现
            </Button>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {/* 待审组切换条 */}
            <div className="flex flex-wrap items-center gap-2">
              {groups.map((g, idx) => {
                const isSelected = activeGroup?.id === g.id
                return (
                  <Button
                    key={g.id}
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setSelectedGroupId(g.id)}
                    className={cn(
                      "shadow-none",
                      isSelected &&
                        "border-amber-400 bg-[var(--warning-bg)] text-amber-900 hover:bg-amber-100/80"
                    )}
                  >
                    <span>待审 #{idx + 1}</span>
                    <span>{g.teamName}</span>
                    <span className="font-mono font-semibold">口播相似度 {g.similarity}%</span>
                  </Button>
                )
              })}
            </div>

            {activeGroup && (
              <>
                {/* 相似度判定摘要条 */}
                <div className="rounded-xl border border-amber-200 bg-[var(--warning-bg)] p-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="text-sm font-semibold text-amber-950">
                      {activeGroup.judgeRule}
                    </div>
                    <div className="flex items-center gap-3 text-xs text-amber-800">
                      <span className="inline-flex items-center gap-1">
                        <Clock size={13} />
                        {activeGroup.durationDiffText}
                      </span>
                      <span>渠道：{activeGroup.sourceLabel}</span>
                    </div>
                  </div>
                  <div className="px-3 py-1.5 rounded-lg bg-white/90 border border-amber-200 text-right">
                    <div className="text-xs text-amber-700">口播相似度</div>
                    <div className="text-base font-bold font-mono text-amber-950">
                      {activeGroup.similarity}%
                    </div>
                  </div>
                </div>

                {/* 左右并排对照卡片 */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {[
                    {
                      side: "base",
                      item: activeGroup.baseMaterial,
                      badgeClass: "bg-[var(--gray-100)] text-[var(--text-title)]",
                      hookClass: "bg-red-50 border-red-200",
                      hookLabelClass: "text-red-700",
                      hookTag: "老片前 3 秒钩子",
                    },
                    {
                      side: "candidate",
                      item: activeGroup.candidateMaterial,
                      badgeClass: "bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]",
                      hookClass: "bg-emerald-50 border-emerald-200",
                      hookLabelClass: "text-emerald-700",
                      hookTag: "新片换前 3 秒钩子（差异高亮）",
                    },
                  ].map(({ side, item, badgeClass, hookClass, hookLabelClass, hookTag }) => (
                    <div
                      key={side}
                      className={cn(
                        "rounded-xl border bg-[var(--bg-card)] p-4 flex flex-col gap-3",
                        side === "candidate"
                          ? "border-[var(--brand-primary-border)]"
                          : "border-[var(--border-base)]"
                      )}
                    >
                      {/* 顶部标签 */}
                      <div className="flex items-center justify-between gap-2">
                        <span className={cn("px-2.5 py-0.5 rounded-full text-xs font-medium", badgeClass)}>
                          {item.label}
                        </span>
                        <span className="px-2 py-0.5 rounded-md font-mono text-xs bg-[var(--gray-100)] text-[var(--text-secondary)]">
                          {item.durationText}
                        </span>
                      </div>

                      {/* 迷你首镜封面条 */}
                      <div
                        className="rounded-lg p-3.5 text-white relative overflow-hidden"
                        style={{ background: item.coverGradient }}
                      >
                        <div className="text-xs text-white/80">首镜画面特征</div>
                        <div className="mt-1 text-sm font-medium leading-relaxed">
                          {item.hookFrameDesc}
                        </div>
                      </div>

                      {/* 标题与硬指标 */}
                      <div>
                        <h4 className="text-sm font-semibold leading-snug text-[var(--text-title)]">
                          {item.title}
                        </h4>
                        <div className="mt-1 text-xs font-medium text-[var(--text-secondary)]">
                          {item.metricsText}
                        </div>
                      </div>

                      {/* 前 3 秒钩子差异高亮块 */}
                      <div className={cn("rounded-lg border p-3", hookClass)}>
                        <div className={cn("text-xs font-semibold flex items-center gap-1", hookLabelClass)}>
                          <Sparkles size={13} />
                          {hookTag}
                        </div>
                        <p className="mt-1.5 text-sm leading-relaxed font-medium text-[var(--text-title)]">
                          “{item.hookScript}”
                        </p>
                      </div>

                      {/* 后段台词高度相似块 */}
                      <div className="rounded-lg border border-[var(--border-light)] bg-[var(--gray-50)] p-3">
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="font-medium text-[var(--text-secondary)]">
                            后段正文台词（高度重合区）
                          </span>
                          <span className="font-mono text-[var(--text-disabled)]">
                            重合度 {activeGroup.similarity}%
                          </span>
                        </div>
                        <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                          {item.bodyScript}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* 底部双裁决按钮 */}
                <div className="rounded-xl border border-[var(--border-base)] bg-[var(--gray-25)] p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
                  <div className="text-sm text-[var(--text-secondary)]">
                    确认新片前 3 秒钩子有独立借鉴价值时，建议选择「保留为新钩子」单独入库。
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => onDecideGroup(activeGroup.id, "merge")}
                    >
                      <Link2 size={15} />
                      确认为重复（归并至老片）
                    </Button>
                    <Button
                      type="button"
                      onClick={() => onDecideGroup(activeGroup.id, "keep_new")}
                    >
                      <CheckCircle2 size={15} />
                      保留为新钩子（独立入库）
                    </Button>
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
