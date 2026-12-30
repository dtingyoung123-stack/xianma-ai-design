"use client"

import { useMemo, useState } from "react"
import {
  AlertCircle,
  BarChart3,
  Flame,
  Info,
  Play,
  RotateCcw,
} from "lucide-react"
import { Button } from "@/components/ui/button"

const REASON_TO_ADVICE = {
  "画面质感/调性与品牌不符": "建议在任务规则中补充高质感优先特征或人工选用正例",
  "存在合规/夸大功效风险": "建议在任务「排除词黑名单」补充高危功效词，提前自动拦截",
  "卖点/人群与本品不匹配": "建议收紧「精准词」并补充错配词到排除黑名单",
  "已拍过同类创意无需重复": "可去「创意拆解库 → 高频选题」切换新切入角度",
  "前 3 秒钩子弱或节奏偏慢": "建议在广告模式调高 3s 完播率达标门槛（如 50% → 60%）",
  "数据疑似异常/非目标受众": "建议提高 KOC 互动门槛（如转赞比 ≥ 2%）过滤刷量水号",
  快捷标记放弃: "建议在详情抽屉登记具体放弃原因，便于系统自动反哺规则优化",
}

export default function ReviewView({
  currentRole,
  scopedMaterials,
  crossMaterials = [],
  actionMap,
  correctionLogs,
  onOpenMaterial,
  onRestoreAbandoned,
  onNavigateTasks,
}) {
  const isUnassigned = currentRole.id === "unassigned"
  const [showCaliberHint, setShowCaliberHint] = useState(false)

  const stats = useMemo(() => {
    const qualifiedPool = scopedMaterials.filter((m) => m.bucket === "qualified")
    const total = scopedMaterials.length
    const selected = scopedMaterials.filter((m) => actionMap[m.id]?.status === "selected")
    const abandoned = scopedMaterials.filter((m) => actionMap[m.id]?.status === "abandoned")
    const favorited = scopedMaterials.filter((m) => actionMap[m.id]?.status === "favorited")
    const crossPicked = crossMaterials.filter(
      (m) => actionMap[m.id]?.status === "selected" || actionMap[m.id]?.status === "favorited"
    )
    const adoptRate =
      qualifiedPool.length > 0 ? Math.round((selected.length / qualifiedPool.length) * 100) : 0

    // 统计放弃原因分布
    const reasonCounter = {}
    abandoned.forEach((m) => {
      const r = actionMap[m.id]?.abandonReason || "快捷标记放弃"
      reasonCounter[r] = (reasonCounter[r] || 0) + 1
    })
    const reasonDist = Object.entries(reasonCounter)
      .map(([reason, count]) => ({
        reason,
        count,
        pct: abandoned.length > 0 ? Math.round((count / abandoned.length) * 100) : 0,
        advice: REASON_TO_ADVICE[reason] || "可在监测任务中微调词表或门槛",
      }))
      .sort((a, b) => b.count - a.count)

    // 高频复跑母版（累计出现 >= 2 次，或已有 mergedCount）
    const repeatMasters = scopedMaterials.filter(
      (m) => (m.mergedCount || 0) >= 1 || (m.dedupStatus || "").includes("累计出现")
    )

    return {
      total,
      qualifiedCount: qualifiedPool.length,
      selected,
      abandoned,
      favoritedCount: favorited.length,
      crossPickedCount: crossPicked.length,
      adoptRate,
      reasonDist,
      repeatMasters,
    }
  }, [scopedMaterials, crossMaterials, actionMap])

  const aiAccuracyPct = Math.max(82, 100 - correctionLogs.length * 3)

  return (
    <div className="p-6 space-y-5 max-w-[1440px] w-full mx-auto pb-10">
      {/* 轻量标题与按需展开口径说明 */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BarChart3 size={16} className="text-[var(--brand-primary)] shrink-0" />
            <h2 className="text-sm font-semibold text-[var(--text-title)]">
              选片效果复盘 · {currentRole.teamName}
            </h2>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setShowCaliberHint((v) => !v)}
              className="h-7 px-2 text-xs text-[var(--text-secondary)] hover:text-[var(--text-title)]"
            >
              <Info size={13} />
              统计口径
            </Button>
          </div>
          {!isUnassigned && (
            <Button type="button" variant="outline" size="sm" onClick={onNavigateTasks} className="shadow-none">
              去「监测任务」调规则 →
            </Button>
          )}
        </div>

        {showCaliberHint && (
          <div className="rounded-xl border border-sky-200 bg-[var(--info-bg)] px-4 py-2.5 text-xs text-sky-900">
            <strong>V1.0 防混账统计口径：</strong>
            {isUnassigned
              ? "当前为无归属同事视角，个人收藏仅个人私有，不计入任何业务团队的任务选用率。"
              : `当前视角为「${currentRole.teamName}」；本队任务选用率 = 本队已选用 ÷ 本队已达标入池，「跨品类借鉴」单独单列统计，不混入本队选用率。`}
          </div>
        )}
      </div>

      {/* 顶部 4 项 KPI */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-[var(--brand-primary-border)] bg-[var(--brand-primary-soft)]/50 p-4">
          <div className="text-xs text-[var(--brand-primary)] font-medium">本队任务选用率</div>
          <div className="mt-1.5 text-2xl font-bold font-mono text-[var(--brand-primary)]">
            {stats.adoptRate}%{" "}
            <span className="text-xs font-medium text-[var(--text-secondary)]">
              ({stats.selected.length} / {stats.qualifiedCount} 条达标)
            </span>
          </div>
          <div className="mt-1 text-xs text-[var(--text-secondary)]">
            仅衡量本队词表与门槛精准度，不含跨品类
          </div>
        </div>

        <div className="rounded-xl border border-[var(--border-base)] bg-[var(--bg-card)] p-4">
          <div className="text-xs text-[var(--text-secondary)]">跨品类借鉴数（单独统计）</div>
          <div className="mt-1.5 text-2xl font-bold font-mono text-sky-700">
            {stats.crossPickedCount} <span className="text-xs font-normal text-[var(--text-secondary)]">条</span>
          </div>
          <div className="mt-1 text-xs text-[var(--text-secondary)]">
            外部公共池借鉴/收藏，不拉高本队任务选用率
          </div>
        </div>

        <div className="rounded-xl border border-[var(--border-base)] bg-[var(--bg-card)] p-4">
          <div className="text-xs text-[var(--text-secondary)]">团队已放弃素材（可撤回）</div>
          <div className="mt-1.5 text-2xl font-bold font-mono text-[var(--text-title)]">
            {stats.abandoned.length} <span className="text-xs font-normal text-[var(--text-secondary)]">条</span>
          </div>
          <div className="mt-1 text-xs text-[var(--text-secondary)]">
            本队入池共 {stats.total} 条 · 个人收藏 {stats.favoritedCount} 条
          </div>
        </div>

        <div className="rounded-xl border border-[var(--border-base)] bg-[var(--bg-card)] p-4">
          <div className="text-xs text-[var(--text-secondary)]">AI 拆解分类健康度</div>
          <div className="mt-1.5 text-2xl font-bold font-mono text-[var(--success)]">
            {aiAccuracyPct}%
          </div>
          <div className="mt-1 text-xs text-[var(--text-secondary)]">
            近 30 天人工纠偏 {correctionLogs.length} 次（管理员后台可采纳调优）
          </div>
        </div>
      </div>

      {/* 中区：放弃原因分布与反哺建议 + 高频复跑母版 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* 左：放弃原因分布与反哺建议 */}
        <section className="rounded-xl border border-[var(--border-base)] bg-[var(--bg-card)] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[var(--text-title)] flex items-center gap-1.5">
              <AlertCircle size={15} className="text-amber-600" />
              放弃原因分布与规则调优反哺
            </h3>
            <span className="text-xs text-[var(--text-secondary)]">
              共 {stats.abandoned.length} 条放弃样本
            </span>
          </div>

          {stats.reasonDist.length === 0 ? (
            <div className="rounded-lg bg-[var(--gray-50)] border border-[var(--border-light)] p-6 text-center text-xs text-[var(--text-secondary)]">
              当前视角暂无放弃记录；在「爆款发现」标记放弃并登记原因后，此处将自动生成规则优化建议。
            </div>
          ) : (
            <div className="space-y-3">
              {stats.reasonDist.map((item) => (
                <div key={item.reason} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[var(--text-title)]">{item.reason}</span>
                    <span className="font-mono text-[var(--text-secondary)]">
                      {item.count} 条（{item.pct}%）
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[var(--gray-100)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[var(--brand-primary)]"
                      style={{ width: `${item.pct}%` }}
                    />
                  </div>
                  <div className="text-xs text-[var(--text-secondary)]">
                    优化建议：{item.advice}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 右：高频复跑母版榜 */}
        <section className="rounded-xl border border-[var(--border-base)] bg-[var(--bg-card)] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[var(--text-title)] flex items-center gap-1.5">
              <Flame size={15} className="text-[var(--brand-primary)]" />
              高频复跑爆款母版（累计出现 ≥ 2 次 · 重点复刻）
            </h3>
          </div>

          {stats.repeatMasters.length === 0 ? (
            <div className="rounded-lg bg-[var(--gray-50)] border border-[var(--border-light)] p-6 text-center text-xs text-[var(--text-secondary)]">
              当「疑似同源待复核」中确认归并重复版本后，对应老片将自动记入「高频复跑母版」榜单，便于拉出来重点复刻。
            </div>
          ) : (
            <div className="space-y-2.5">
              {stats.repeatMasters.map((m) => (
                <div
                  key={m.id}
                  className="rounded-lg border border-[var(--brand-primary-border)] bg-[var(--brand-primary-soft)]/30 p-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[var(--text-title)] truncate">
                      {m.title}
                    </div>
                    <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                      {m.cardMetricsText} · {m.dedupStatus}
                    </div>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => onOpenMaterial(m)}
                    className="shadow-none shrink-0"
                  >
                    <Play size={13} />
                    去复刻
                  </Button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* 已放弃素材找回与撤回明细 */}
      {stats.abandoned.length > 0 && (
        <section className="rounded-xl border border-[var(--border-base)] bg-[var(--bg-card)] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[var(--border-light)] flex items-center justify-between">
            <span className="text-sm font-semibold text-[var(--text-title)]">
              团队已放弃明细回查（防误杀 · 支持一键撤回恢复）
            </span>
          </div>
          <div className="divide-y divide-[var(--border-light)]">
            {stats.abandoned.map((m) => {
              const act = actionMap[m.id]
              return (
                <div
                  key={m.id}
                  className="px-5 py-3 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[var(--text-title)] truncate">
                      {m.title}
                    </div>
                    <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                      操作人：{act?.operatorName || currentRole.shortLabel} · 原因：{act?.abandonReason || "快捷标记放弃"} · 时间：{act?.updatedAt || "刚刚"}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => onOpenMaterial(m)}
                      className="shadow-none"
                    >
                      查看详情
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => onRestoreAbandoned(m)}
                      className="text-[var(--brand-primary)]"
                    >
                      <RotateCcw size={13} />
                      撤回恢复
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      )}
    </div>
  )
}
