"use client"

import { useState } from "react"
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Download,
  Edit3,
  GitBranch,
  Info,
  Layers,
  Plus,
  Server,
  ShieldCheck,
  X,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import ViralSelect from "./ViralSelect"

const CONFIG_TABS = [
  { id: "channels", label: "数据源与解析运维" },
  { id: "category-mapping", label: "渠道类目映射表" },
  { id: "rules", label: "公共规则与纠偏日志" },
]

const GROUP_OPTIONS = [
  { value: "main", label: "平台主营品类（团队任务）" },
  { value: "external_general", label: "外部通用大类（跨品类任务）" },
]

export default function SystemConfigView({
  channels,
  apiQuota = { dailyLimit: 1000, todayUsed: 146 },
  categoryMappings = [],
  pendingMappings,
  correctionLogs,
  onToggleChannel,
  onUpdateApiLimit,
  onUpdateCategoryMapping,
  onAddCategoryMapping,
  onUpdateCorrectionStatus,
  onConfirmMapping,
  onShowToast,
}) {
  const [activeTab, setActiveTab] = useState("channels")
  const [limitDraft, setLimitDraft] = useState(String(apiQuota.dailyLimit || 1000))
  const [logFilter, setLogFilter] = useState("all")

  // 渠道类目映射表状态
  const [mappingGroupFilter, setMappingGroupFilter] = useState("all")
  const [showMappingHint, setShowMappingHint] = useState(false)
  const [editingRowId, setEditingRowId] = useState(null)
  const [editDaduoduoText, setEditDaduoduoText] = useState("")
  const [editJichuangText, setEditJichuangText] = useState("")
  const [addingMapping, setAddingMapping] = useState(false)
  const [newName, setNewName] = useState("")
  const [newGroup, setNewGroup] = useState("external_general")
  const [newDaduoduo, setNewDaduoduo] = useState("")
  const [newJichuang, setNewJichuang] = useState("")

  const [mappingDrafts, setMappingDrafts] = useState(() =>
    Object.fromEntries(pendingMappings.map((m) => [m.id, m.suggestedCategory]))
  )

  const usagePct = Math.min(
    100,
    Math.round(((apiQuota.todayUsed || 0) / Math.max(1, apiQuota.dailyLimit || 1000)) * 100)
  )

  const filteredCorrectionLogs = correctionLogs.filter((log) => {
    const st = log.reviewStatus || "pending"
    if (logFilter === "all") return true
    return st === logFilter
  })

  const pendingCorrectionCount = correctionLogs.filter(
    (log) => (log.reviewStatus || "pending") === "pending"
  ).length

  const visibleMappings = categoryMappings.filter((row) => {
    if (mappingGroupFilter === "all") return true
    return row.group === mappingGroupFilter
  })

  const allCategoryTargetOptions = categoryMappings.map((row) => ({
    value: row.name,
    label: `${row.name}（${row.group === "main" ? "主营" : "外部大类"}）`,
  }))

  const splitList = (text) =>
    text
      .split(/[、,，\n]+/)
      .map((s) => s.trim())
      .filter(Boolean)

  const startEditRow = (row) => {
    setEditingRowId(row.id)
    setEditDaduoduoText((row.daduoduoCategories || []).join("、"))
    setEditJichuangText((row.jichuangCategories || []).join("、"))
  }

  const saveEditRow = (row) => {
    onUpdateCategoryMapping?.(row.id, {
      daduoduoCategories: splitList(editDaduoduoText),
      jichuangCategories: splitList(editJichuangText),
    })
    setEditingRowId(null)
  }

  const handleAddMapping = () => {
    const trimmed = newName.trim()
    if (!trimmed) {
      onShowToast("请输入统一大类名称", "info")
      return
    }
    if (categoryMappings.some((m) => m.name === trimmed)) {
      onShowToast(`映射表中已存在「${trimmed}」，请直接编辑原记录`, "info")
      return
    }
    onAddCategoryMapping?.({
      id: `cm_custom_${Date.now()}`,
      name: trimmed,
      group: newGroup,
      daduoduoCategories: splitList(newDaduoduo).length ? splitList(newDaduoduo) : [trimmed],
      jichuangCategories: splitList(newJichuang).length ? splitList(newJichuang) : [trimmed],
      usage: newGroup === "main" ? "团队任务" : "跨品类共享默认任务",
    })
    setNewName("")
    setNewDaduoduo("")
    setNewJichuang("")
    setAddingMapping(false)
  }

  const handleExportCorrections = () => {
    const jsonText = JSON.stringify(correctionLogs, null, 2)
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(jsonText).catch(() => {})
    }
    onShowToast(
      `已导出 ${correctionLogs.length} 条 AI 纠偏错题集（JSON 已复制，可直接用于 Prompt 调优）`,
      "success"
    )
  }

  return (
    <div className="p-6 space-y-5 max-w-[1440px] w-full mx-auto pb-10">
      {/* 管理员专属标识 + 3 个独立子页面 Tab */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center p-1 rounded-lg border border-[var(--border-base)] bg-[var(--bg-card)]">
          {CONFIG_TABS.map((tab) => {
            const isActive = activeTab === tab.id
            const badge =
              tab.id === "category-mapping"
                ? pendingMappings.length
                : tab.id === "rules"
                ? pendingCorrectionCount
                : null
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
                {badge !== null && badge > 0 && (
                  <span
                    className={cn(
                      "px-1.5 py-0.5 rounded-full text-xs font-mono leading-none",
                      isActive
                        ? "bg-white/20 text-white"
                        : "bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]"
                    )}
                  >
                    {badge}
                  </span>
                )}
              </button>
            )
          })}
        </div>

        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-[var(--gray-100)] text-[var(--text-secondary)]">
          <ShieldCheck size={13} className="text-[var(--brand-primary)]" />
          仅平台管理员可见 · 数据源底层由研发统一接入
        </span>
      </div>

      {/* ================= Tab 1：数据源与解析运维（API 安全阀置顶 + 4 渠道紧凑单行列表） ================= */}
      {activeTab === "channels" && (
        <div className="space-y-4">
          {/* 阿里云解析 API 每日成本安全阀（置顶紧凑条，默认 1,000 次/日） */}
          <div className="rounded-xl border border-[var(--brand-primary-border)] bg-[var(--brand-primary-soft)]/25 px-5 py-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <ShieldCheck size={15} className="text-[var(--brand-primary)] shrink-0" />
                <h3 className="text-sm font-semibold text-[var(--text-title)]">
                  阿里云解析 API 每日调用上限
                </h3>
                <span className="text-xs font-mono text-[var(--text-secondary)]">
                  今日已用 <strong className="text-[var(--text-title)]">{apiQuota.todayUsed}</strong> /{" "}
                  <strong className="text-[var(--brand-primary)]">{apiQuota.dailyLimit}</strong> 次（{usagePct}%）
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <input
                  type="number"
                  min={100}
                  max={50000}
                  step={100}
                  value={limitDraft}
                  onChange={(e) => setLimitDraft(e.target.value)}
                  aria-label="每日解析 API 调用上限"
                  className="w-24 h-8 px-2.5 rounded-md border border-[var(--border-base)] bg-white text-xs font-mono text-[var(--text-title)] outline-none focus:border-[var(--brand-primary)]"
                />
                <span className="text-xs text-[var(--text-secondary)]">次/日</span>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    const parsed = Math.max(100, Number(limitDraft) || 1000)
                    setLimitDraft(String(parsed))
                    onUpdateApiLimit?.(parsed)
                  }}
                >
                  保存上限
                </Button>
              </div>
            </div>
            <div className="h-1.5 rounded-full bg-white border border-[var(--border-light)] overflow-hidden">
              <div
                className="h-full rounded-full bg-[var(--brand-primary)] transition-all"
                style={{ width: `${usagePct}%` }}
              />
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              单条解析失败自动重试 3 次，超 3 次跳过并写入「异常监控与补跑」提醒；触达当日上限暂停剩余解析，基础素材照常入库。
            </p>
          </div>

          {/* 4 大数据源通道清爽单行列表 */}
          <div className="rounded-xl border border-[var(--border-base)] bg-[var(--bg-card)] overflow-hidden">
            <div className="px-5 py-3 border-b border-[var(--border-light)] flex items-center justify-between text-xs text-[var(--text-secondary)]">
              <span className="font-semibold text-sm text-[var(--text-title)]">数据源与解析通道</span>
              <span>共 {channels.length} 个通道 · 即创默认落盘站内播原片</span>
            </div>
            <div className="divide-y divide-[var(--border-light)]">
              {channels.map((ch) => (
                <div
                  key={ch.id}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[var(--gray-25)]/60 transition-colors"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Server size={14} className="text-[var(--brand-primary)] shrink-0" />
                      <span className="text-sm font-medium text-[var(--text-title)]">{ch.name}</span>
                      <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-[var(--gray-100)] text-[var(--text-secondary)]">
                        {ch.costLabel}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] truncate">{ch.detail}</p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 text-xs font-medium",
                        ch.enabled ? "text-[var(--success)]" : "text-[var(--text-disabled)]"
                      )}
                    >
                      <CheckCircle2 size={13} />
                      {ch.enabled ? ch.statusText : "已停用"}
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => onToggleChannel(ch.id)}
                      className="shadow-none"
                    >
                      {ch.enabled ? "停用" : "启用"}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ================= Tab 2：渠道类目映射表（独立完整视图） ================= */}
      {activeTab === "category-mapping" && (
        <div className="space-y-5">
          {showMappingHint && (
            <div className="rounded-xl border border-sky-200 bg-[var(--info-bg)] px-4 py-3 text-xs text-sky-900 flex items-center gap-2">
              <Info size={15} className="text-sky-600 shrink-0" />
              <span>
                <strong>唯一 1 张双向映射表，正反通吃：</strong>
                抓数时按此表把团队任务/跨品类任务自动翻译为达多多与即创原生类目精准拉榜；入库时按同一张表反向归类。修改或新增外部通用大类后，监测任务与筛选框即时联动。
              </span>
            </div>
          )}

          {/* 1. 完整双向渠道类目映射表 */}
          <section className="rounded-xl border border-[var(--border-base)] bg-[var(--bg-card)] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[var(--border-light)] flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2">
                  <GitBranch size={15} className="text-[var(--brand-primary)]" />
                  <h3 className="text-sm font-semibold text-[var(--text-title)]">
                    渠道类目映射总表（共 {categoryMappings.length} 条）
                  </h3>
                </div>
                <div className="inline-flex items-center p-0.5 rounded-lg border border-[var(--border-base)] bg-[var(--gray-50)] text-xs">
                  {[
                    { id: "all", label: "全部" },
                    {
                      id: "main",
                      label: `平台主营 (${categoryMappings.filter((m) => m.group === "main").length})`,
                    },
                    {
                      id: "external_general",
                      label: `外部通用大类 (${categoryMappings.filter((m) => m.group === "external_general").length})`,
                    },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setMappingGroupFilter(opt.id)}
                      className={cn(
                        "h-6 px-2.5 rounded-md font-medium transition-colors cursor-pointer",
                        mappingGroupFilter === opt.id
                          ? "bg-white text-[var(--brand-primary)] shadow-xs"
                          : "text-[var(--text-secondary)] hover:text-[var(--text-title)]"
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setShowMappingHint((v) => !v)}
                  className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-title)]"
                >
                  <Info size={13} />
                  映射说明
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setAddingMapping((v) => !v)}
                >
                  <Plus size={13} />
                  新增类目映射
                </Button>
              </div>
            </div>

            {/* 新增映射内联表单 */}
            {addingMapping && (
              <div className="px-5 py-4 border-b border-[var(--border-base)] bg-[var(--brand-primary-soft)]/25 space-y-3">
                <div className="text-xs font-semibold text-[var(--brand-primary)]">
                  新增一条渠道类目映射（保存后即时同步至跨品类任务与筛选下拉）
                </div>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs text-[var(--text-secondary)]">统一大类名称</label>
                    <input
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      placeholder="例如：运动户外"
                      className="w-full h-8 px-2.5 rounded-md border border-[var(--border-base)] bg-white text-xs text-[var(--text-title)] outline-none focus:border-[var(--brand-primary)]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs text-[var(--text-secondary)]">归属分组</label>
                    <ViralSelect
                      size="sm"
                      ariaLabel="选择归属分组"
                      value={newGroup}
                      options={GROUP_OPTIONS}
                      onChange={setNewGroup}
                      className="w-full bg-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs text-[var(--text-secondary)]">达多多原生类目（顿号分隔）</label>
                    <input
                      value={newDaduoduo}
                      onChange={(e) => setNewDaduoduo(e.target.value)}
                      placeholder="例如：运动户外 / 露营装备"
                      className="w-full h-8 px-2.5 rounded-md border border-[var(--border-base)] bg-white text-xs text-[var(--text-title)] outline-none focus:border-[var(--brand-primary)]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs text-[var(--text-secondary)]">巨量即创原生类目（顿号分隔）</label>
                    <input
                      value={newJichuang}
                      onChange={(e) => setNewJichuang(e.target.value)}
                      placeholder="例如：运动户外"
                      className="w-full h-8 px-2.5 rounded-md border border-[var(--border-base)] bg-white text-xs text-[var(--text-title)] outline-none focus:border-[var(--brand-primary)]"
                    />
                  </div>
                </div>
                <div className="flex items-center justify-end gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setAddingMapping(false)}
                    className="shadow-none"
                  >
                    取消
                  </Button>
                  <Button type="button" size="sm" onClick={handleAddMapping}>
                    确认新增映射
                  </Button>
                </div>
              </div>
            )}

            {/* 映射表格 */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[var(--border-light)] bg-[var(--gray-25)] text-[var(--text-secondary)]">
                    <th className="py-2.5 px-4 font-semibold w-[140px]">统一大类</th>
                    <th className="py-2.5 px-3 font-semibold w-[120px]">分组</th>
                    <th className="py-2.5 px-3 font-semibold">对应达多多原生类目</th>
                    <th className="py-2.5 px-3 font-semibold">对应巨量即创原生类目</th>
                    <th className="py-2.5 px-3 font-semibold w-[150px]">用途</th>
                    <th className="py-2.5 px-4 font-semibold text-right w-[130px]">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-light)]">
                  {visibleMappings.map((row) => {
                    const isEditing = editingRowId === row.id
                    return (
                      <tr key={row.id} className="hover:bg-[var(--gray-25)]/70">
                        <td className="py-3 px-4 font-semibold text-[var(--text-title)]">
                          {row.name}
                        </td>
                        <td className="py-3 px-3">
                          <span
                            className={cn(
                              "inline-flex px-2 py-0.5 rounded-md text-[11px] font-medium",
                              row.group === "main"
                                ? "bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]"
                                : "bg-sky-50 text-sky-700"
                            )}
                          >
                            {row.group === "main" ? "平台主营" : "外部通用大类"}
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          {isEditing ? (
                            <input
                              value={editDaduoduoText}
                              onChange={(e) => setEditDaduoduoText(e.target.value)}
                              className="w-full h-8 px-2 rounded border border-[var(--brand-primary)] bg-white text-xs text-[var(--text-title)] outline-none"
                            />
                          ) : (
                            <div className="flex flex-wrap gap-1">
                              {(row.daduoduoCategories || []).map((c) => (
                                <span
                                  key={c}
                                  className="px-2 py-0.5 rounded bg-[var(--gray-100)] text-[var(--text-body)]"
                                >
                                  {c}
                                </span>
                              ))}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3">
                          {isEditing ? (
                            <input
                              value={editJichuangText}
                              onChange={(e) => setEditJichuangText(e.target.value)}
                              className="w-full h-8 px-2 rounded border border-[var(--brand-primary)] bg-white text-xs text-[var(--text-title)] outline-none"
                            />
                          ) : (
                            <div className="flex flex-wrap gap-1">
                              {(row.jichuangCategories || []).map((c) => (
                                <span
                                  key={c}
                                  className="px-2 py-0.5 rounded bg-[var(--gray-100)] text-[var(--text-body)]"
                                >
                                  {c}
                                </span>
                              ))}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3 text-[var(--text-secondary)]">{row.usage}</td>
                        <td className="py-3 px-4 text-right">
                          {isEditing ? (
                            <div className="inline-flex items-center gap-1">
                              <Button
                                type="button"
                                size="sm"
                                onClick={() => saveEditRow(row)}
                                className="h-7 px-2 text-xs"
                              >
                                <Check size={12} />
                                保存
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                onClick={() => setEditingRowId(null)}
                                className="h-7 px-1.5 text-xs"
                              >
                                <X size={12} />
                              </Button>
                            </div>
                          ) : (
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => startEditRow(row)}
                              className="h-7 px-2 text-xs text-[var(--text-secondary)] hover:text-[var(--brand-primary)]"
                            >
                              <Edit3 size={12} />
                              调整映射
                            </Button>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* 2. 待确认外部类目映射队列（确认后直接追加进上方映射总表） */}
          <section className="rounded-xl border border-[var(--border-base)] bg-[var(--bg-card)] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[var(--border-light)] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertTriangle size={15} className="text-amber-600" />
                <h3 className="text-sm font-semibold text-[var(--text-title)]">
                  待确认外部类目映射队列（确认 1 次即永久写入上方总表）
                </h3>
              </div>
              <span className="text-xs text-[var(--text-secondary)]">
                剩余 {pendingMappings.length} 条待确认
              </span>
            </div>

            {pendingMappings.length === 0 ? (
              <div className="p-6 text-center text-xs text-[var(--success)] bg-[var(--success-bg)]/40">
                ✓ 当前无待核外部类目映射，所有外部渠道类目均已自动对齐至上方映射总表。
              </div>
            ) : (
              <div className="divide-y divide-[var(--border-light)]">
                {pendingMappings.map((item) => {
                  const chosen = mappingDrafts[item.id] || item.suggestedCategory
                  return (
                    <div
                      key={item.id}
                      className="px-5 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="px-2 py-0.5 rounded bg-[var(--gray-100)] text-[var(--text-body)] font-medium">
                            {item.source}
                          </span>
                          <strong className="text-sm text-[var(--text-title)]">
                            {item.rawCategory}
                          </strong>
                          <span className="text-[var(--text-secondary)]">（涉及 {item.sampleCount} 条新素材）</span>
                        </div>
                        <div className="text-xs text-[var(--text-secondary)] truncate">
                          代表样本：{item.sampleTitle}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <ViralSelect
                          size="sm"
                          ariaLabel="选择映射后的统一大类"
                          prefix="映射至"
                          value={chosen}
                          options={allCategoryTargetOptions}
                          onChange={(val) =>
                            setMappingDrafts((prev) => ({ ...prev, [item.id]: val }))
                          }
                        />
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => onConfirmMapping(item.id, chosen)}
                        >
                          确认并写入总表
                        </Button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* ================= Tab 3：公共规则与纠偏日志 ================= */}
      {activeTab === "rules" && (
        <div className="space-y-5">
          {/* 1. AI 识别纠偏日志（与第 2 阶段「修正类型」实时联动！） */}
          <section className="rounded-xl border border-[var(--border-base)] bg-[var(--bg-card)] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[var(--border-light)] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertTriangle size={15} className="text-amber-600" />
                <h3 className="text-sm font-semibold text-[var(--text-title)]">
                  AI 拆解纠偏日志（与「创意拆解库 → 修正类型」实时联动）
                </h3>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center p-0.5 rounded-lg border border-[var(--border-base)] bg-[var(--gray-50)] text-xs">
                  {[
                    { id: "all", label: "全部" },
                    { id: "pending", label: `待处理 (${pendingCorrectionCount})` },
                    { id: "adopted", label: "已采纳" },
                    { id: "ignored", label: "已忽略" },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setLogFilter(opt.id)}
                      className={cn(
                        "h-6 px-2.5 rounded-md font-medium transition-colors cursor-pointer",
                        logFilter === opt.id
                          ? "bg-white text-[var(--brand-primary)] shadow-xs"
                          : "text-[var(--text-secondary)] hover:text-[var(--text-title)]"
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleExportCorrections}
                  className="shadow-none"
                >
                  <Download size={13} />
                  导出纠偏错题集
                </Button>
              </div>
            </div>

            <div className="divide-y divide-[var(--border-light)]">
              {filteredCorrectionLogs.length === 0 ? (
                <div className="p-6 text-center text-xs text-[var(--text-secondary)]">
                  当前筛选状态下暂无纠偏记录。
                </div>
              ) : (
                filteredCorrectionLogs.map((log) => {
                  const reviewStatus = log.reviewStatus || "pending"
                  return (
                    <div
                      key={log.id}
                      className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="px-2 py-0.5 rounded bg-[var(--gray-100)] text-[var(--text-secondary)]">
                            {log.fromType}
                          </span>
                          <span className="text-[var(--text-disabled)]">→</span>
                          <span className="px-2 py-0.5 rounded bg-[var(--brand-primary-soft)] text-[var(--brand-primary)] font-semibold">
                            {log.toType}
                          </span>
                          <span className="text-[var(--text-secondary)]">{log.category}</span>
                          <span className="text-[var(--text-disabled)]">
                            · {log.operator} · {log.time}
                          </span>
                        </div>
                        <p className="text-sm text-[var(--text-title)] truncate">
                          原句：“{log.hookSnippet}”
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {reviewStatus === "pending" ? (
                          <>
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => onUpdateCorrectionStatus?.(log.id, "adopted")}
                            >
                              采纳写回规则
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => onUpdateCorrectionStatus?.(log.id, "ignored")}
                              className="shadow-none"
                            >
                              忽略
                            </Button>
                          </>
                        ) : (
                          <span
                            className={cn(
                              "px-2.5 py-1 rounded-md text-xs font-medium border",
                              reviewStatus === "adopted"
                                ? "bg-[var(--success-bg)] border-emerald-200 text-[var(--success)]"
                                : "bg-[var(--gray-50)] border-[var(--border-light)] text-[var(--text-secondary)]"
                            )}
                          >
                            {log.status}
                          </span>
                        )}
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </section>

          {/* 2. 全局公共阈值参数总览 */}
          <section className="rounded-xl border border-[var(--border-base)] bg-[var(--bg-card)] p-5 space-y-3">
            <h3 className="text-sm font-semibold text-[var(--text-title)] flex items-center gap-1.5">
              <Layers size={15} className="text-[var(--brand-primary)]" />
              全局公共阈值参数（管理员可调，实时驱动公共引擎）
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div className="rounded-lg border border-[var(--border-light)] bg-[var(--gray-25)] p-3.5 space-y-1">
                <div className="font-semibold text-[var(--text-title)]">创意拆解库总准入与保鲜</div>
                <div className="text-[var(--text-secondary)]">• 有效人声口播 ≥ 30 字（排除纯 BGM）</div>
                <div className="text-[var(--text-secondary)]">• 高频痛点近 30 天 ≥ 2 条上榜</div>
                <div className="text-[var(--text-secondary)]">• 连续 60 天无新增爆款自动降权</div>
              </div>
              <div className="rounded-lg border border-[var(--border-light)] bg-[var(--gray-25)] p-3.5 space-y-1">
                <div className="font-semibold text-[var(--text-title)]">三关轻量去重阈值（70/70 校准）</div>
                <div className="text-[var(--text-secondary)]">• 口播相似度 ≥ 80% → 自动归并老片</div>
                <div className="text-[var(--text-secondary)]">• 口播相似度 45%–79% → 疑似同源人工对照</div>
                <div className="text-[var(--text-secondary)]">• 时长差保护红线：≤ 2.0 秒</div>
              </div>
              <div className="rounded-lg border border-[var(--border-light)] bg-[var(--gray-25)] p-3.5 space-y-1">
                <div className="font-semibold text-[var(--text-title)]">跨品类共享默认任务（管理员专属）</div>
                <div className="text-[var(--text-secondary)]">• 外部大类直接读取「渠道类目映射表」</div>
                <div className="text-[var(--text-secondary)]">• KOC 粉&lt;10万且赞≥1万 · CID 消耗1000+且3s≥60%</div>
                <div className="text-[var(--text-secondary)]">• 每日 06:00 巡检 · 单日择优上限 30 条 · 0 风控</div>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  )
}
