"use client"

import { useMemo, useState } from "react"
import {
  Award,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Edit3,
  Film,
  Flame,
  Info,
  Layers,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Star,
  TrendingUp,
  Video,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import ViralSelect from "./ViralSelect"
import {
  GOLDEN_HOOKS,
  HOOK_TYPE_ENUMS,
  HOT_TOPICS,
  LIBRARY_GATE_SUMMARY,
  SHOOT_MODE_META,
  STORYBOARD_TEMPLATES,
} from "../data/mockCreativeLibrary"

const LIBRARY_TABS = [
  { id: "hooks", label: "黄金 3 秒钩子库", icon: Sparkles },
  { id: "topics", label: "高频爆款选题 / 痛点库", icon: TrendingUp },
  { id: "templates", label: "可复刻分镜模板库", icon: Layers },
]

// 对齐先马设计平台全局品类主字典
const CATEGORY_OPTIONS = [
  { value: "all", label: "全部品类（含跨品类借鉴）" },
  { value: "personal_care", label: "个护类" },
  { value: "imported_supplements", label: "进口保健品类" },
]

const SOURCE_OPTIONS = [
  { value: "all", label: "全部渠道" },
  { value: "daduoduo", label: "达多多（KOC）" },
  { value: "jichuang", label: "巨量即创（CID）" },
]

const HOOK_TYPE_FILTER_OPTIONS = [
  { value: "all", label: "全部类型" },
  ...HOOK_TYPE_ENUMS,
]

const PERIOD_OPTIONS = [
  { value: "7d", label: "近 7 天" },
  { value: "30d", label: "近 30 天" },
  { value: "90d", label: "近 90 天" },
]

const DURATION_OPTIONS = [
  { value: "all", label: "全部时长" },
  { value: "short", label: "短节奏（≤30秒）" },
  { value: "medium", label: "中节奏（31–45秒）" },
  { value: "long", label: "完整演示（>45秒）" },
]

const SORT_OPTIONS = [
  { value: "verified", label: "已验证爆款数优先" },
  { value: "team", label: "团队选用优先" },
  { value: "recent", label: "最新活跃优先" },
]

const TAB_RULE_DETAILS = {
  hooks:
    "准入规则：广告 CID 需 3s 完播 ≥ 任务达标线；达人 KOC 取达标爆款首句口播 + 前 3 秒画面动作；团队选用或「保留为新钩子」直通。复合钩子按「实验对比 > 价格反差 > 权威避坑 > 痛点反问 > 结果直给 > 其他创意」判主类型。",
  topics:
    "准入规则：单条不成趋势，严格在单个平台标准品类内聚类；近 30 天同痛点累计达标爆款 ≥ 2 条（或累计复跑 ≥ 2 次）才正式上榜。",
  templates:
    "准入规则：宁缺毋滥，按原片真实转折弹性拆解为 2–6 个节拍（不强行凑 4 格）并单列「核心爆点元素」；需命中「重点推荐 / 累计出现 ≥ 2 次 / 团队选用认证」任一才入库。",
}

function renderFormulaWithHighlights(text) {
  const parts = text.split(/(【[^】]+】)/g)
  return parts.map((part, idx) =>
    part.startsWith("【") && part.endsWith("】") ? (
      <span
        key={idx}
        className="mx-0.5 px-1.5 py-0.5 rounded bg-[var(--brand-primary-soft)] text-[var(--brand-primary)] font-semibold"
      >
        {part}
      </span>
    ) : (
      <span key={idx}>{part}</span>
    )
  )
}

function ShootModeBadge({ shootMode }) {
  const meta = SHOOT_MODE_META[shootMode]
  if (!meta) return null
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium",
        meta.tone === "easy"
          ? "bg-emerald-50 text-emerald-700 border border-emerald-200/70"
          : meta.tone === "highlight"
          ? "bg-sky-50 text-sky-700 border border-sky-200/70"
          : "bg-[var(--gray-100)] text-[var(--text-secondary)]"
      )}
    >
      <Video size={11} />
      {meta.label}
    </span>
  )
}

export default function CreativeLibraryView({
  defaultCategory,
  isUnassignedRole = false,
  allMaterials,
  savedIds,
  onToggleSaveCreative,
  onRecordCorrection,
  onOpenRelatedMaterials,
  onShowToast,
}) {
  const [activeTab, setActiveTab] = useState("hooks")
  const [category, setCategory] = useState(defaultCategory || "all")
  const [source, setSource] = useState("all")
  const [hookType, setHookType] = useState("all")
  const [period, setPeriod] = useState("30d")
  const [durationBucket, setDurationBucket] = useState("all")
  const [sortBy, setSortBy] = useState("verified")
  const [showGateRule, setShowGateRule] = useState(false)

  // 可变钩子列表（支持运营一键「修正类型」并实时写入全局纠偏日志）
  const [hooksState, setHooksState] = useState(GOLDEN_HOOKS)
  // 展开查看某痛点下全部关联爆款
  const [expandedTopicId, setExpandedTopicId] = useState(null)

  const materialMap = useMemo(
    () => Object.fromEntries(allMaterials.map((m) => [m.id, m])),
    [allMaterials]
  )

  const toggleSave = (id, label) => {
    if (onToggleSaveCreative) {
      onToggleSaveCreative(id, label)
    }
  }

  const handleCorrectHookType = (hookId, nextTypeValue) => {
    const nextMeta = HOOK_TYPE_ENUMS.find((t) => t.value === nextTypeValue)
    const target = hooksState.find((h) => h.id === hookId)
    if (!nextMeta || !target || target.hookType === nextTypeValue) return

    const oldLabel = target.hookTypeLabel
    setHooksState((prev) =>
      prev.map((h) =>
        h.id === hookId
          ? {
              ...h,
              hookType: nextMeta.value,
              hookTypeLabel: nextMeta.label,
              manuallyCorrected: true,
            }
          : h
      )
    )
    if (onRecordCorrection) {
      onRecordCorrection({
        hookSnippet: target.exampleText,
        fromType: oldLabel,
        toType: nextMeta.label,
        category: target.categoryLabel,
      })
    }
    onShowToast(
      `已修正为「${nextMeta.label}」并实时写入纠偏日志（管理员可在「系统配置」查看与导出）`,
      "success"
    )
  }

  const copyText = (text, toastMsg) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {})
    }
    onShowToast(toastMsg, "success")
  }

  const openLinked = (ids, firstId = null) => {
    const linked = (ids || []).map((id) => materialMap[id]).filter(Boolean)
    if (linked.length === 0) {
      onShowToast("当前筛选视角下暂无对应原片样本", "info")
      return
    }
    onOpenRelatedMaterials(linked, firstId || linked[0].id)
  }

  // 过滤 & 排序：Tab 1 钩子库
  const filteredHooks = useMemo(() => {
    return hooksState
      .filter((item) => {
        if (category !== "all" && item.category !== category) return false
        if (source !== "all" && item.source !== source) return false
        if (hookType !== "all" && item.hookType !== hookType) return false
        return true
      })
      .sort((a, b) => {
        if (sortBy === "team") return b.teamSelectedCount - a.teamSelectedCount
        if (sortBy === "recent") return a.lastActiveDaysAgo - b.lastActiveDaysAgo
        return b.verifiedCount - a.verifiedCount
      })
  }, [hooksState, category, source, hookType, sortBy])

  // 过滤 & 排序：Tab 2 高频选题 / 痛点库
  const filteredTopics = useMemo(() => {
    return HOT_TOPICS.filter((item) => {
      if (category !== "all" && item.category !== category) return false
      if (source !== "all" && item.source !== source) return false
      if (period && !item.periods.includes(period)) return false
      return true
    }).sort((a, b) => {
      if (sortBy === "team") return b.teamSelectedCount - a.teamSelectedCount
      if (sortBy === "recent") return a.lastActiveDaysAgo - b.lastActiveDaysAgo
      return b.burstCount30d - a.burstCount30d
    })
  }, [category, source, period, sortBy])

  // 过滤 & 排序：Tab 3 可复刻分镜模板库
  const filteredTemplates = useMemo(() => {
    return STORYBOARD_TEMPLATES.filter((item) => {
      if (category !== "all" && item.category !== category) return false
      if (source !== "all" && item.source !== source) return false
      if (durationBucket !== "all" && item.durationBucket !== durationBucket) return false
      return true
    }).sort((a, b) => {
      if (sortBy === "team") return b.teamSelectedCount - a.teamSelectedCount
      if (sortBy === "recent") return a.lastActiveDaysAgo - b.lastActiveDaysAgo
      return b.verifiedCount - a.verifiedCount
    })
  }, [category, source, durationBucket, sortBy])

  const tabCounts = {
    hooks: filteredHooks.length,
    topics: filteredTopics.length,
    templates: filteredTemplates.length,
  }

  const hasCustomFilter =
    category !== (defaultCategory || "all") ||
    source !== "all" ||
    (activeTab === "hooks" && hookType !== "all") ||
    (activeTab === "topics" && period !== "30d") ||
    (activeTab === "templates" && durationBucket !== "all") ||
    sortBy !== "verified"

  const resetFilters = () => {
    setCategory(defaultCategory || "all")
    setSource("all")
    setHookType("all")
    setPeriod("30d")
    setDurationBucket("all")
    setSortBy("verified")
  }

  const buildTemplateCopyText = (tpl) => {
    const modeLabel = SHOOT_MODE_META[tpl.shootMode]?.label || ""
    const lines = [
      `【可复刻分镜模板】${tpl.name}（${tpl.durationLabel} · ${tpl.categoryLabel} · ${modeLabel}）`,
      `适用场景：${tpl.applicableScene}`,
      `核心爆点元素（不可丢）：${(tpl.coreViralElements || []).join(" / ")}`,
      "",
      ...tpl.steps.map(
        (s) =>
          `${s.timeRatio} ${s.beatTitle}\n- 画面动作：${s.visualGuide}\n- 口播公式：${s.scriptFormula}`
      ),
    ]
    return lines.join("\n")
  }

  return (
    <div className="p-6 space-y-4 max-w-[1440px] w-full mx-auto">
      {/* 顶部 3 个核心 Tab + 准入规则透明抽屉开关 */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center p-1 rounded-lg border border-[var(--border-base)] bg-[var(--bg-card)]">
          {LIBRARY_TABS.map((tab) => {
            const Icon = tab.icon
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
                <Icon size={15} />
                <span>{tab.label}</span>
                <span
                  className={cn(
                    "px-1.5 py-0.5 rounded-full text-xs font-mono leading-none",
                    isActive
                      ? "bg-white/20 text-white"
                      : "bg-[var(--gray-100)] text-[var(--text-secondary)]"
                  )}
                >
                  {tabCounts[tab.id]}
                </span>
              </button>
            )
          })}
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setShowGateRule((v) => !v)}
          className="shadow-none text-[var(--text-secondary)]"
        >
          <Info size={14} />
          入库与归并规则
          {showGateRule ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </Button>
      </div>

      {/* 可折叠准入规则说明条 */}
      {showGateRule && (
        <div className="rounded-xl border border-sky-200 bg-[var(--info-bg)] px-4 py-3 text-xs leading-relaxed text-sky-900 space-y-1">
          <div className="font-semibold flex items-center gap-1.5">
            <CheckCircle2 size={14} className="text-sky-600 shrink-0" />
            <span>{LIBRARY_GATE_SUMMARY}</span>
          </div>
          <p className="text-sky-800">{TAB_RULE_DETAILS[activeTab]}</p>
        </div>
      )}

      {/* 固定 4 项筛选条（三 Tab 位置完全对齐不跳动） */}
      <div className="rounded-xl border border-[var(--border-base)] bg-[var(--bg-card)] px-4 py-3 flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-secondary)] mr-1">
          <SlidersHorizontal size={15} />
          筛选
        </span>

        {/* 位置 1：平台标准品类 */}
        <ViralSelect
          size="sm"
          ariaLabel="筛选品类"
          prefix="品类"
          value={category}
          options={CATEGORY_OPTIONS}
          active={category !== "all"}
          onChange={setCategory}
          contentClassName="min-w-[210px]"
        />

        {/* 位置 2：来源 */}
        <ViralSelect
          size="sm"
          ariaLabel="筛选渠道来源"
          prefix="来源"
          value={source}
          options={SOURCE_OPTIONS}
          active={source !== "all"}
          onChange={setSource}
        />

        {/* 位置 3：当前 Tab 专属细分筛选 */}
        {activeTab === "hooks" ? (
          <ViralSelect
            size="sm"
            ariaLabel="筛选钩子类型"
            prefix="钩子类型"
            value={hookType}
            options={HOOK_TYPE_FILTER_OPTIONS}
            active={hookType !== "all"}
            onChange={setHookType}
          />
        ) : activeTab === "topics" ? (
          <ViralSelect
            size="sm"
            ariaLabel="筛选统计周期"
            prefix="周期"
            value={period}
            options={PERIOD_OPTIONS}
            active={period !== "30d"}
            onChange={setPeriod}
          />
        ) : (
          <ViralSelect
            size="sm"
            ariaLabel="筛选适用时长"
            prefix="适用时长"
            value={durationBucket}
            options={DURATION_OPTIONS}
            active={durationBucket !== "all"}
            onChange={setDurationBucket}
          />
        )}

        {/* 位置 4：排序 */}
        <ViralSelect
          size="sm"
          ariaLabel="排序方式"
          prefix="排序"
          value={sortBy}
          options={SORT_OPTIONS}
          active={sortBy !== "verified"}
          onChange={setSortBy}
          contentClassName="min-w-[180px]"
        />

        {hasCustomFilter && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={resetFilters}
            className="ml-auto text-[var(--brand-primary)] hover:text-[var(--brand-primary-hover)] hover:bg-[var(--brand-primary-soft)]"
          >
            <RotateCcw size={13} />
            重置筛选
          </Button>
        )}
      </div>

      {/* ================= Tab 1：黄金 3 秒钩子库 ================= */}
      {activeTab === "hooks" && (
        filteredHooks.length === 0 ? (
          <EmptyLibraryState onReset={resetFilters} />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pb-8">
            {filteredHooks.map((hook) => {
              const isSaved = savedIds.has(hook.id)
              return (
                <article
                  key={hook.id}
                  className="rounded-xl border border-[var(--border-base)] bg-[var(--bg-card)] p-5 flex flex-col justify-between gap-4 hover:border-[var(--gray-300)] hover:shadow-[var(--shadow-card-hover)] transition-all"
                >
                  <div className="space-y-3">
                    {/* 顶部标签行：钩子类型 + 品类 + 拍摄形态 + 团队选用 */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-2.5 py-0.5 rounded-md text-xs font-semibold bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]">
                          {hook.hookTypeLabel}
                          {hook.manuallyCorrected ? " · 已人工纠偏" : ""}
                        </span>
                        <span className="px-2 py-0.5 rounded-md text-xs font-medium bg-[var(--gray-100)] text-[var(--text-body)]">
                          {hook.categoryLabel}
                        </span>
                        <ShootModeBadge shootMode={hook.shootMode} />
                        {hook.isTeamCertified && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-[var(--success-bg)] text-[var(--success)]">
                            <Award size={12} />
                            团队选用
                          </span>
                        )}
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--brand-primary)]">
                        <Flame size={13} />
                        已验证 {hook.verifiedCount} 条爆款
                      </span>
                    </div>

                    {/* 可填空口播句式 */}
                    <div className="rounded-lg border border-[var(--border-light)] bg-[var(--gray-25)] p-3.5">
                      <div className="text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                        可复刻口播句式（山茶红【】槽位可替换本品卖点）
                      </div>
                      <p className="text-sm font-medium leading-relaxed text-[var(--text-title)]">
                        “{renderFormulaWithHighlights(hook.formulaText)}”
                      </p>
                      <p className="mt-2 text-xs text-[var(--text-secondary)] leading-relaxed">
                        真实原句：{hook.exampleText}
                      </p>
                    </div>

                    {/* 配套画面动作 + 适用场景 */}
                    <div className="space-y-1.5 text-xs">
                      <div className="flex items-start gap-2">
                        <Camera size={14} className="text-[var(--brand-primary)] shrink-0 mt-0.5" />
                        <span className="text-[var(--text-body)] leading-relaxed">
                          <strong className="text-[var(--text-title)]">配套画面动作：</strong>
                          {hook.visualAction}
                        </span>
                      </div>
                      <div className="flex items-start gap-2">
                        <Sparkles size={14} className="text-[var(--text-secondary)] shrink-0 mt-0.5" />
                        <span className="text-[var(--text-secondary)]">
                          <strong className="text-[var(--text-body)]">适用场景：</strong>
                          {hook.applicableScene}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* 底部数据与操作栏（含轻量「修正类型」纠错入口） */}
                  <div className="pt-3 border-t border-[var(--border-light)] flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs text-[var(--text-secondary)]">
                      <span className="font-medium text-[var(--text-title)]">{hook.avgMetricText}</span>
                      <span className="mx-1.5 text-[var(--gray-300)]">|</span>
                      <span>{hook.sourceLabel} · {hook.entryReason}</span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {!isUnassignedRole && (
                        <DropdownMenu>
                          <DropdownMenuTrigger
                            render={
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                className="px-2 text-xs text-[var(--text-secondary)] hover:text-[var(--text-title)]"
                                title="觉得系统分类不准？点此修正并记入调优日志"
                              />
                            }
                          >
                            <Edit3 size={12} />
                            修正类型
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" sideOffset={6} className="min-w-[168px]">
                            <DropdownMenuGroup>
                              <DropdownMenuLabel>修正钩子主类型（记入纠偏日志）</DropdownMenuLabel>
                              <DropdownMenuRadioGroup
                                value={hook.hookType}
                                onValueChange={(val) => handleCorrectHookType(hook.id, val)}
                              >
                                {HOOK_TYPE_ENUMS.map((opt) => (
                                  <DropdownMenuRadioItem key={opt.value} value={opt.value}>
                                    {opt.label}
                                  </DropdownMenuRadioItem>
                                ))}
                              </DropdownMenuRadioGroup>
                            </DropdownMenuGroup>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}

                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          copyText(
                            `【${hook.hookTypeLabel}钩子 · ${SHOOT_MODE_META[hook.shootMode]?.label || ""}】\n口播句式：${hook.formulaText}\n配套画面：${hook.visualAction}`,
                            "已复制钩子句式与画面动作，可直接发编导填词"
                          )
                        }
                        className="shadow-none"
                      >
                        <Copy size={13} />
                        复制句式
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => openLinked(hook.relatedMaterialIds)}
                        className="shadow-none"
                      >
                        <Play size={13} />
                        看原片 ({hook.relatedMaterialIds.length})
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => toggleSave(hook.id, hook.hookTypeLabel + "钩子")}
                        className={cn(
                          "px-2.5 shadow-none",
                          isSaved &&
                            "border-amber-300 bg-[var(--warning-bg)] text-amber-700 hover:bg-amber-100/80"
                        )}
                        title={isSaved ? "已收藏" : "收藏此钩子"}
                      >
                        <Star size={13} className={isSaved ? "fill-current" : ""} />
                      </Button>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        )
      )}

      {/* ================= Tab 2：高频爆款选题 / 痛点库 ================= */}
      {activeTab === "topics" && (
        filteredTopics.length === 0 ? (
          <EmptyLibraryState onReset={resetFilters} />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pb-8">
            {filteredTopics.map((topic, index) => {
              const linkedMaterials = topic.relatedMaterialIds
                .map((id) => materialMap[id])
                .filter(Boolean)
              const isExpanded = expandedTopicId === topic.id

              return (
                <article
                  key={topic.id}
                  className="rounded-xl border border-[var(--border-base)] bg-[var(--bg-card)] p-5 flex flex-col justify-between gap-4 hover:border-[var(--gray-300)] hover:shadow-[var(--shadow-card-hover)] transition-all"
                >
                  <div className="space-y-3.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded-md text-xs font-bold font-mono bg-[var(--brand-primary)] text-white">
                            TOP {index + 1}
                          </span>
                          <span className="px-2 py-0.5 rounded-md text-xs font-medium bg-[var(--gray-100)] text-[var(--text-body)]">
                            {topic.categoryLabel}
                          </span>
                          <span className="px-2 py-0.5 rounded-md text-xs font-medium bg-[var(--gray-100)] text-[var(--text-secondary)]">
                            {topic.sourceLabel}
                          </span>
                        </div>
                        <h3 className="text-base font-semibold text-[var(--text-title)]">
                          {topic.topicName}
                        </h3>
                      </div>

                      <div className="shrink-0 rounded-lg border border-[var(--brand-primary-border)] bg-[var(--brand-primary-soft)] px-3 py-1.5 text-right">
                        <div className="text-xs text-[var(--brand-primary)]">
                          {period === "7d" ? "近 7 天起量" : period === "90d" ? "近 90 天起量" : "近 30 天起量"}
                        </div>
                        <div className="text-lg font-bold font-mono text-[var(--brand-primary)] leading-tight">
                          {topic.burstCount30d} 条
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--text-secondary)]">
                      <span>
                        平均表现：<strong className="text-[var(--text-title)]">{topic.avgPerformanceText}</strong>
                      </span>
                      <span>
                        高频复跑：<strong className="text-[var(--text-title)]">{topic.repeatRunCount} 次</strong>
                      </span>
                      <span>
                        团队选用：<strong className="text-[var(--brand-primary)]">{topic.teamSelectedCount} 条</strong>
                      </span>
                    </div>

                    <p className="text-sm text-[var(--text-body)] leading-relaxed">
                      {topic.summary}
                    </p>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs text-[var(--text-secondary)] mr-0.5">高频切入角度：</span>
                      {topic.angles.map((ang) => (
                        <span
                          key={ang}
                          className="px-2.5 py-0.5 rounded-full text-xs bg-[var(--gray-50)] border border-[var(--border-base)] text-[var(--text-body)]"
                        >
                          {ang}
                        </span>
                      ))}
                    </div>

                    <div className="rounded-lg border border-[var(--border-light)] bg-[var(--gray-25)] p-3 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-[var(--text-title)]">
                          代表爆款案例（点击直接打开详情回看原片）
                        </span>
                        {linkedMaterials.length > 2 && (
                          <button
                            type="button"
                            onClick={() => setExpandedTopicId(isExpanded ? null : topic.id)}
                            className="text-[var(--brand-primary)] hover:underline cursor-pointer"
                          >
                            {isExpanded ? "收起" : `展开全部 (${linkedMaterials.length})`}
                          </button>
                        )}
                      </div>

                      <div className="space-y-1.5">
                        {(isExpanded ? linkedMaterials : linkedMaterials.slice(0, 2)).map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => openLinked(topic.relatedMaterialIds, m.id)}
                            className="w-full flex items-center justify-between gap-2.5 p-2 rounded-lg bg-white border border-[var(--border-light)] hover:border-[var(--brand-primary-border)] hover:bg-[var(--brand-primary-soft)]/40 transition-colors text-left cursor-pointer"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div
                                className="w-8 h-10 rounded-md shrink-0 flex items-center justify-center text-white"
                                style={{ background: m.coverTheme?.gradient }}
                              >
                                <Play size={12} className="fill-current ml-0.5" />
                              </div>
                              <div className="min-w-0">
                                <div className="text-xs font-medium text-[var(--text-title)] truncate">
                                  {m.title}
                                </div>
                                <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                                  {m.cardMetricsText} · {m.durationText}
                                </div>
                              </div>
                            </div>
                            <span className="text-xs font-medium text-[var(--brand-primary)] shrink-0">
                              回看 →
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[var(--border-light)] flex items-center justify-between gap-2">
                    <span className="text-xs text-[var(--text-secondary)]">
                      上榜依据：同品类达标爆款 ≥ 2 条自动聚类
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => openLinked(topic.relatedMaterialIds)}
                      className="shadow-none"
                    >
                      <Film size={13} />
                      连刷该痛点爆款 ({linkedMaterials.length})
                    </Button>
                  </div>
                </article>
              )
            })}
          </div>
        )
      )}

      {/* ================= Tab 3：可复刻分镜模板库（2–6 段弹性节奏 + 核心爆点元素） ================= */}
      {activeTab === "templates" && (
        filteredTemplates.length === 0 ? (
          <EmptyLibraryState onReset={resetFilters} />
        ) : (
          <div className="space-y-4 pb-8">
            {filteredTemplates.map((tpl) => {
              const isSaved = savedIds.has(tpl.id)
              const stepCount = tpl.steps.length
              return (
                <article
                  key={tpl.id}
                  className="rounded-xl border border-[var(--border-base)] bg-[var(--bg-card)] p-5 space-y-4 hover:border-[var(--gray-300)] hover:shadow-[var(--shadow-card-hover)] transition-all"
                >
                  {/* 模板头部信息 */}
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-2.5 py-0.5 rounded-md text-xs font-medium bg-[var(--gray-100)] text-[var(--text-body)]">
                          {tpl.categoryLabel}
                        </span>
                        <ShootModeBadge shootMode={tpl.shootMode} />
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-[var(--gray-100)] text-[var(--text-secondary)]">
                          <Clock size={12} />
                          {tpl.durationLabel}
                        </span>
                        {tpl.gateBadges.map((badge) => (
                          <span
                            key={badge}
                            className={cn(
                              "px-2 py-0.5 rounded-md text-xs font-medium",
                              badge.includes("团队认证")
                                ? "bg-[var(--success-bg)] text-[var(--success)]"
                                : "bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]"
                            )}
                          >
                            {badge}
                          </span>
                        ))}
                      </div>
                      <h3 className="text-base font-semibold text-[var(--text-title)]">
                        {tpl.name}
                      </h3>
                      <p className="text-xs text-[var(--text-secondary)]">
                        适用场景：{tpl.applicableScene} ·{" "}
                        <strong className="text-[var(--text-body)]">{tpl.bestPerformanceText}</strong> ·{" "}
                        已验证 <strong className="text-[var(--brand-primary)]">{tpl.verifiedCount}</strong> 条爆款
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        type="button"
                        size="sm"
                        onClick={() =>
                          copyText(
                            buildTemplateCopyText(tpl),
                            `已复制「${tpl.name}」完整 ${stepCount} 段分镜脚本框架与核心爆点元素`
                          )
                        }
                      >
                        <Copy size={14} />
                        一键复制分镜框架
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => openLinked(tpl.relatedMaterialIds)}
                        className="shadow-none"
                      >
                        <Play size={14} />
                        看标杆原片 ({tpl.relatedMaterialIds.length})
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => toggleSave(tpl.id, tpl.name)}
                        className={cn(
                          "px-2.5 shadow-none",
                          isSaved &&
                            "border-amber-300 bg-[var(--warning-bg)] text-amber-700 hover:bg-amber-100/80"
                        )}
                        title={isSaved ? "已收藏" : "收藏此模板"}
                      >
                        <Star size={14} className={isSaved ? "fill-current" : ""} />
                      </Button>
                    </div>
                  </div>

                  {/* 原片核心爆点元素（防止模板化失真） */}
                  {tpl.coreViralElements && tpl.coreViralElements.length > 0 && (
                    <div className="rounded-lg border border-amber-200/80 bg-[var(--warning-bg)]/60 px-3.5 py-2.5 flex flex-wrap items-center gap-2 text-xs">
                      <span className="inline-flex items-center gap-1 font-semibold text-amber-900 shrink-0">
                        <Sparkles size={13} className="text-amber-600" />
                        核心爆点元素（复刻不可丢）：
                      </span>
                      {tpl.coreViralElements.map((el) => (
                        <span
                          key={el}
                          className="px-2 py-0.5 rounded-md bg-white/90 border border-amber-200 text-amber-950 font-medium"
                        >
                          {el}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* 弹性 2–6 段分镜骨架网格（按原片实际转折切分，不强行凑 4 格） */}
                  <div
                    className={cn(
                      "grid grid-cols-1 gap-3",
                      stepCount === 3
                        ? "md:grid-cols-3"
                        : stepCount === 4
                        ? "md:grid-cols-2 xl:grid-cols-4"
                        : "md:grid-cols-2 lg:grid-cols-3"
                    )}
                  >
                    {tpl.steps.map((step) => (
                      <div
                        key={step.beatTitle}
                        className="rounded-lg border border-[var(--border-light)] bg-[var(--gray-25)] p-3.5 flex flex-col gap-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[var(--text-title)]">
                            {step.beatTitle}
                          </span>
                          <span className="px-1.5 py-0.5 rounded font-mono text-[11px] bg-white border border-[var(--border-base)] text-[var(--text-secondary)] shrink-0">
                            {step.timeRatio}
                          </span>
                        </div>
                        <div className="text-xs leading-relaxed text-[var(--text-secondary)]">
                          <strong className="text-[var(--text-body)]">画面：</strong>
                          {step.visualGuide}
                        </div>
                        <div className="mt-auto pt-2 border-t border-[var(--border-light)] text-xs leading-relaxed text-[var(--text-title)]">
                          <strong className="text-[var(--brand-primary)]">口播：</strong>
                          {renderFormulaWithHighlights(step.scriptFormula)}
                        </div>
                      </div>
                    ))}
                  </div>
                </article>
              )
            })}
          </div>
        )
      )}
    </div>
  )
}

function EmptyLibraryState({ onReset }) {
  return (
    <div className="rounded-xl border border-dashed border-[var(--border-base)] bg-[var(--bg-card)] py-16 px-6 text-center">
      <div className="w-12 h-12 rounded-xl bg-[var(--gray-100)] text-[var(--text-secondary)] mx-auto mb-3 flex items-center justify-center">
        <Layers size={20} />
      </div>
      <p className="text-sm font-medium text-[var(--text-title)]">
        当前筛选条件下暂无已沉淀的创意资产
      </p>
      <p className="mt-1 text-xs text-[var(--text-secondary)]">
        可切换「全部品类（含跨品类借鉴）」或重置筛选条件查看更多。
      </p>
      <Button type="button" size="sm" onClick={onReset} className="mt-4">
        重置筛选
      </Button>
    </div>
  )
}
