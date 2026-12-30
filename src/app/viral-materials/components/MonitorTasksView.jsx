"use client"

import { useMemo, useState } from "react"
import {
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  FileSpreadsheet,
  Globe,
  Info,
  Play,
  Plus,
  Radar,
  RefreshCw,
  RotateCcw,
  Settings,
  ShieldCheck,
  Upload,
  Wand2,
  X,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import OrganizationScopeSelector from "@/components/OrganizationScopeSelector"
import { organizationTree } from "@/data/demo/admin"
import ViralSelect from "./ViralSelect"
import {
  AI_KEYWORD_PRESETS,
  DEFAULT_CID_THRESHOLDS,
  DEFAULT_KOC_THRESHOLDS,
  PLATFORM_STANDARD_CATEGORIES,
} from "../data/mockPhase3Data"

const TASK_TABS = [
  { id: "team", label: "团队任务" },
  { id: "personal", label: "个人任务（V1.1）" },
  { id: "exceptions", label: "异常监控与补跑" },
]

const MODE_CHOICES = [
  {
    id: "koc",
    title: "达人 KOC / 带货视频",
    desc: "达多多专业版 + 阿里云解析全量提取口播",
  },
  {
    id: "cid",
    title: "广告投放 / CID 素材",
    desc: "巨量即创热门素材（千川 / CID 消耗与 3s 完播）",
  },
]

const SPEND_TIER_OPTIONS = [
  { value: "500+", label: "500+（平台估算）" },
  { value: "1000+", label: "1000+（平台估算）" },
  { value: "5000+", label: "5000+（平台估算）" },
]

const CELEBRITY_POLICY_OPTIONS = [
  { value: "标待核入观察池", label: "标待核入观察池（默认）" },
  { value: "直接淘汰", label: "命中直接淘汰" },
  { value: "正常放行", label: "正常放行" },
]

const ROLE_DEFAULT_ORG = {
  yima_op: "org-yima-douyin",
  xiyou_op: "org-innovation-duobaoge",
}

function flattenOrgMap(nodes, map = {}, parentPath = "") {
  nodes.forEach((n) => {
    const path = parentPath ? `${parentPath} / ${n.name}` : n.name
    map[n.id] = path
    if (n.children?.length) flattenOrgMap(n.children, map, path)
  })
  return map
}

function getModesLabel(modes = []) {
  const hasKoc = modes.includes("koc")
  const hasCid = modes.includes("cid")
  if (hasKoc && hasCid) return "KOC + CID（双轨）"
  if (hasCid) return "广告投放 / CID 素材"
  return "达人 KOC / 带货视频"
}

function getChannelLabel(modes = []) {
  const hasKoc = modes.includes("koc")
  const hasCid = modes.includes("cid")
  if (hasKoc && hasCid) return "达多多专业版 + 巨量即创（双轨）"
  if (hasCid) return "巨量即创（热门素材）"
  return "达多多专业版 + 阿里云解析/开源转写"
}

export default function MonitorTasksView({
  currentRole,
  tasks,
  exceptions,
  categoryMappings = [],
  initialTab = "team",
  onSaveTask,
  onToggleTask,
  onRunTaskNow,
  onRetryException,
  onImportComplete,
  onShowToast,
}) {
  const [activeTab, setActiveTab] = useState(initialTab)
  const [editingTask, setEditingTask] = useState(null)
  const [importModalOpen, setImportModalOpen] = useState(false)
  const [showRuleHint, setShowRuleHint] = useState(false)

  const orgNameMap = useMemo(() => flattenOrgMap(organizationTree), [])

  // 按角色隔离可见任务：团队运营仅看本队任务；管理员看全部（含置顶默认跨品类公共任务）；无归属看公开任务（只读）
  const visibleTasks = useMemo(() => {
    if (currentRole.id === "admin") return tasks
    if (currentRole.id === "unassigned") {
      return tasks.filter((t) => t.isPublicCross)
    }
    return tasks.filter((t) => !t.isPublicCross && t.teamId === currentRole.teamId)
  }, [tasks, currentRole.id, currentRole.teamId])

  const canEditTask = (task) => {
    if (task.isPublicCross) return currentRole.id === "admin"
    if (currentRole.id === "admin") return true
    if (currentRole.id === "unassigned") return false
    return task.teamId === currentRole.teamId
  }

  const pendingExceptionCount = exceptions.filter((e) => e.status === "pending").length

  const openNewTaskDrawer = () => {
    if (currentRole.id === "unassigned") {
      onShowToast("无归属同事仅可查看公开任务，新建团队任务请联系管理员分配团队", "info")
      return
    }
    const defaultCat = currentRole.id === "xiyou_op" ? "进口保健品类" : "个护类"
    const defaultOrgId = ROLE_DEFAULT_ORG[currentRole.id] || "org-yima-douyin"
    const aiPreset = AI_KEYWORD_PRESETS[defaultCat] || AI_KEYWORD_PRESETS["通用"]

    setEditingTask({
      id: `task_custom_${Date.now()}`,
      isNew: true,
      isPublicCross: false,
      name: "",
      teamId: currentRole.teamId === "admin" ? "yima" : currentRole.teamId,
      teamName: orgNameMap[defaultOrgId] || currentRole.teamName,
      orgScopeIds: [defaultOrgId],
      modes: currentRole.id === "xiyou_op" ? ["cid"] : ["koc"],
      platformCategory: defaultCat,
      channel: getChannelLabel(currentRole.id === "xiyou_op" ? ["cid"] : ["koc"]),
      schedule: "每日 06:00 自动巡检",
      enabled: true,
      lastRunAt: "尚未运行",
      lastRunStatus: "pending",
      lastRunSummary: "新建任务，保存后将于次日 06:00 自动巡检（也可立即跑一次）",
      keywords: {
        exact: [...aiPreset.exact],
        related: [...aiPreset.related],
        creative: [],
        exclude: [...aiPreset.exclude],
      },
      kocThresholds: { ...DEFAULT_KOC_THRESHOLDS },
      cidThresholds: { ...DEFAULT_CID_THRESHOLDS },
      cleaningRules: [
        "自动补全跨年发布时间年份",
        "过滤非挂车脏数据与低互动水号",
        "达多多入池素材全量自动解析提取完整口播",
        "纯 BGM 无口播自动打标，不强行编造分镜",
      ],
    })
  }

  return (
    <div className="p-6 space-y-4 max-w-[1440px] w-full mx-auto">
      {/* 顶部 Tab + 右侧两大核心操作 */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center p-1 rounded-lg border border-[var(--border-base)] bg-[var(--bg-card)]">
          {TASK_TABS.map((tab) => {
            const isActive = activeTab === tab.id
            const badge =
              tab.id === "team"
                ? visibleTasks.length
                : tab.id === "exceptions"
                ? pendingExceptionCount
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
                {badge !== null && (
                  <span
                    className={cn(
                      "px-1.5 py-0.5 rounded-full text-xs font-mono leading-none",
                      isActive
                        ? "bg-white/20 text-white"
                        : tab.id === "exceptions" && badge > 0
                        ? "bg-[var(--warning-bg)] text-amber-700"
                        : "bg-[var(--gray-100)] text-[var(--text-secondary)]"
                    )}
                  >
                    {badge}
                  </span>
                )}
              </button>
            )
          })}
        </div>

        <div className="flex items-center gap-2">
          {activeTab === "team" && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setShowRuleHint((v) => !v)}
              className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-title)]"
            >
              <Info size={14} />
              规则说明
            </Button>
          )}
          {currentRole.id !== "unassigned" && (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setImportModalOpen(true)}
                className="shadow-none"
              >
                <Upload size={14} />
                手动导表 / 清单入库
              </Button>
              <Button type="button" size="sm" onClick={openNewTaskDrawer}>
                <Plus size={14} />
                新建团队任务
              </Button>
            </>
          )}
        </div>
      </div>

      {/* ================= Tab 1：团队任务 ================= */}
      {activeTab === "team" && (
        <div className="space-y-4 pb-8">
          {showRuleHint && (
            <div className="rounded-xl border border-sky-200 bg-[var(--info-bg)] px-4 py-3 text-xs text-sky-900 flex items-center gap-2">
              <Info size={15} className="text-sky-600 shrink-0" />
              <span>
                <strong>团队隔离与每日 06:00 自动巡检：</strong>
                团队任务按「适用组织/团队」严格隔离展示，步骤 3 全部门槛参数均支持业务运营按任务自由调整（预填默认值）；全站公共「跨品类共享」外部创意池由管理员专属默认任务统一维护。
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {visibleTasks.map((task) => {
              const editable = canEditTask(task)
              const modes = task.modes || ["koc"]
              return (
                <article
                  key={task.id}
                  className={cn(
                    "rounded-xl border bg-[var(--bg-card)] p-5 flex flex-col justify-between gap-4 transition-colors",
                    task.isPublicCross
                      ? "border-[var(--brand-primary-border)] bg-[var(--brand-primary-soft)]/10"
                      : "border-[var(--border-base)] hover:border-[var(--gray-300)]"
                  )}
                >
                  <div className="space-y-3">
                    {/* 头部：状态与标题 */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {task.isPublicCross && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold bg-[var(--brand-primary)] text-white">
                              <Globe size={11} />
                              公共外部池
                            </span>
                          )}
                          <span
                            className={cn(
                              "px-2 py-0.5 rounded-md text-xs font-medium",
                              modes.includes("koc") && modes.includes("cid")
                                ? "bg-violet-50 text-violet-700"
                                : modes.includes("koc")
                                ? "bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]"
                                : "bg-sky-50 text-sky-700"
                            )}
                          >
                            {getModesLabel(modes)}
                          </span>
                          <span className="px-2 py-0.5 rounded-md text-xs font-medium bg-[var(--gray-100)] text-[var(--text-body)]">
                            {task.platformCategory}
                          </span>
                        </div>
                        <h3 className="text-base font-semibold text-[var(--text-title)] truncate">
                          {task.name}
                        </h3>
                      </div>

                      <div className="text-right text-xs shrink-0 space-y-1">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-medium",
                            task.enabled
                              ? "bg-[var(--success-bg)] text-[var(--success)]"
                              : "bg-[var(--gray-100)] text-[var(--text-secondary)]"
                          )}
                        >
                          <Clock size={11} />
                          {task.enabled ? "06:00 运行中" : "已暂停"}
                        </span>
                        <div className="text-[var(--text-disabled)]">上次：{task.lastRunAt}</div>
                      </div>
                    </div>

                    {/* 清爽 2 行核心摘要（去嵌套套框，信息一眼扫完） */}
                    <div className="pt-2.5 border-t border-[var(--border-light)] space-y-1.5 text-xs text-[var(--text-secondary)]">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span className="inline-flex items-center gap-1 text-[var(--text-body)] font-medium">
                          <Building2 size={12} className="text-[var(--brand-primary)]" />
                          {task.teamName}
                        </span>
                        <span>
                          精准词：<strong className="font-medium text-[var(--text-title)]">{(task.keywords?.exact || []).slice(0, 3).join("、")}</strong>
                        </span>
                        <span>
                          门槛：
                          <strong className="font-medium text-[var(--text-title)]">
                            {modes.includes("koc") && modes.includes("cid")
                              ? `KOC 赞≥${task.kocThresholds?.minLikes} · CID 消耗${task.cidThresholds?.minSpendTier}`
                              : modes.includes("koc")
                              ? `粉<${task.kocThresholds?.maxFollowers} · 赞≥${task.kocThresholds?.minLikes}`
                              : `消耗${task.cidThresholds?.minSpendTier} · 3s ${task.cidThresholds?.minPlay3s}`}
                          </strong>
                        </span>
                      </div>
                      <div className="truncate">
                        最近回执：<span className="text-[var(--text-body)]">{task.lastRunSummary}</span>
                      </div>
                    </div>
                  </div>

                  {/* 操作栏 */}
                  <div className="pt-3 border-t border-[var(--border-light)] flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs text-[var(--text-secondary)]">
                      {task.isPublicCross
                        ? `单日择优上限 ${task.dailyCap || 30} 条 · 供全员跨品类借鉴`
                        : "本队独立隔离池 · 达多多入池全量自动提取口播"}
                    </span>

                    <div className="flex items-center gap-2">
                      {editable ? (
                        <>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => onToggleTask(task.id)}
                            className="shadow-none"
                          >
                            {task.enabled ? "暂停" : "启用"}
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => onRunTaskNow(task)}
                            className="shadow-none"
                          >
                            <Play size={13} />
                            立即跑一次
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => setEditingTask(task)}
                          >
                            <Settings size={13} />
                            配置规则
                          </Button>
                        </>
                      ) : (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => setEditingTask({ ...task, readOnly: true })}
                          className="shadow-none"
                        >
                          查看规则（只读）
                        </Button>
                      )}
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        </div>
      )}

      {/* ================= Tab 2：个人任务（V1.1 开放占位） ================= */}
      {activeTab === "personal" && (
        <div className="rounded-xl border border-dashed border-[var(--border-base)] bg-[var(--bg-card)] p-10 text-center max-w-2xl mx-auto mt-4">
          <div className="w-12 h-12 rounded-xl bg-[var(--brand-primary-soft)] text-[var(--brand-primary)] mx-auto mb-3 flex items-center justify-center">
            <Radar size={22} />
          </div>
          <h3 className="text-base font-semibold text-[var(--text-title)]">
            个人定时监测任务（规划于 V1.1 开放）
          </h3>
          <p className="mt-2 text-sm text-[var(--text-secondary)] leading-relaxed">
            V1.0 优先保障「团队标准任务」稳定产出；V1.1 将开放个人临时建任务（如编导临时盯某款新品或竞品达人），个人任务结果默认私有，支持一键主动分享到团队池。
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setActiveTab("team")}
            className="mt-5 shadow-none"
          >
            返回查看团队任务
          </Button>
        </div>
      )}

      {/* ================= Tab 3：异常监控与补跑（E01–E07） ================= */}
      {activeTab === "exceptions" && (
        <div className="space-y-3 pb-8">
          <div className="rounded-xl border border-[var(--border-base)] bg-[var(--bg-card)] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[var(--border-light)] flex items-center justify-between">
              <span className="text-sm font-semibold text-[var(--text-title)]">
                采集与解析运行日志（严格区分「正常零结果」与「异常失败」）
              </span>
              <span className="text-xs text-[var(--text-secondary)]">
                覆盖 E01 登录过期 / E04 缺原片 / E06 纯 BGM 过滤 / API 触达每日上限告警
              </span>
            </div>

            <div className="divide-y divide-[var(--border-light)]">
              {exceptions.map((ex) => (
                <div
                  key={ex.id}
                  className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={cn(
                          "px-2 py-0.5 rounded-md text-xs font-mono font-semibold",
                          ex.status === "pending"
                            ? "bg-[var(--warning-bg)] text-amber-800"
                            : ex.level === "normal"
                            ? "bg-[var(--success-bg)] text-[var(--success)]"
                            : "bg-[var(--gray-100)] text-[var(--text-secondary)]"
                        )}
                      >
                        {ex.code}
                      </span>
                      <span className="text-sm font-medium text-[var(--text-title)]">
                        {ex.title}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--text-secondary)]">{ex.detail}</p>
                    <div className="text-xs text-[var(--text-disabled)]">
                      {ex.taskName} · {ex.channel} · {ex.occurredAt}
                    </div>
                  </div>

                  <div className="shrink-0">
                    {ex.status === "pending" ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => onRetryException(ex.id)}
                        className="shadow-none"
                      >
                        <RefreshCw size={13} />
                        {ex.actionLabel}
                      </Button>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium bg-[var(--success-bg)] text-[var(--success)]">
                        <CheckCircle2 size={13} />
                        {ex.actionLabel}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ================= 抽屉 ③：任务规则可视化配置抽屉 ================= */}
      {editingTask && (
        <TaskConfigDrawer
          task={editingTask}
          currentRole={currentRole}
          orgNameMap={orgNameMap}
          categoryMappings={categoryMappings}
          onClose={() => setEditingTask(null)}
          onShowToast={onShowToast}
          onSave={(updated) => {
            onSaveTask(updated)
            setEditingTask(null)
          }}
        />
      )}

      {/* ================= 弹窗 ④：手动导表 / 清单入库弹窗 ================= */}
      {importModalOpen && (
        <ManualImportModal
          onClose={() => setImportModalOpen(false)}
          onComplete={(summary) => {
            onImportComplete(summary)
            setImportModalOpen(false)
          }}
        />
      )}
    </div>
  )
}

function TaskConfigDrawer({
  task,
  currentRole,
  orgNameMap,
  categoryMappings = [],
  onClose,
  onSave,
  onShowToast,
}) {
  const isReadOnly = Boolean(task.readOnly)
  const externalGeneralRows = categoryMappings.filter((m) => m.group === "external_general")
  const [draft, setDraft] = useState({
    ...task,
    modes: task.modes || ["koc"],
    orgScopeIds: task.orgScopeIds || [],
    selectedExternalCategories:
      task.selectedExternalCategories || externalGeneralRows.map((r) => r.name),
    kocThresholds: { ...DEFAULT_KOC_THRESHOLDS, ...(task.kocThresholds || {}) },
    cidThresholds: { ...DEFAULT_CID_THRESHOLDS, ...(task.cidThresholds || {}) },
  })
  const [exactText, setExactText] = useState((task.keywords?.exact || []).join("、"))
  const [relatedText, setRelatedText] = useState((task.keywords?.related || []).join("、"))
  const [excludeText, setExcludeText] = useState((task.keywords?.exclude || []).join("、"))

  const allowedScopeIds =
    currentRole.id === "admin" ? null : [ROLE_DEFAULT_ORG[currentRole.id] || "org-yima-douyin"]

  const applyAiKeywordsForCategory = (category, silent = false) => {
    const preset = AI_KEYWORD_PRESETS[category] || AI_KEYWORD_PRESETS["通用"]
    setExactText(preset.exact.join("、"))
    setRelatedText(preset.related.join("、"))
    setExcludeText(preset.exclude.join("、"))
    if (!silent) {
      onShowToast(`已根据「${category}」AI 自动填充推荐词表，你可直接手动增删修改`, "info")
    }
  }

  const handleToggleMode = (modeId) => {
    if (isReadOnly) return
    setDraft((prev) => {
      const exists = prev.modes.includes(modeId)
      if (exists && prev.modes.length === 1) {
        onShowToast("至少需保留 1 种素材模式", "info")
        return prev
      }
      const nextModes = exists
        ? prev.modes.filter((m) => m !== modeId)
        : [...prev.modes, modeId]
      return {
        ...prev,
        modes: nextModes,
        channel: getChannelLabel(nextModes),
      }
    })
  }

  const handleResetThresholds = () => {
    setDraft((prev) => ({
      ...prev,
      kocThresholds: { ...DEFAULT_KOC_THRESHOLDS },
      cidThresholds: { ...DEFAULT_CID_THRESHOLDS },
    }))
    onShowToast("已一键恢复当前模式的推荐默认门槛", "info")
  }

  const handleSubmit = () => {
    const splitWords = (str) =>
      str
        .split(/[、,，\s]+/)
        .map((s) => s.trim())
        .filter(Boolean)

    const resolvedTeamName = draft.isPublicCross
      ? "全公司公共共享"
      : (draft.orgScopeIds || []).length > 0
      ? draft.orgScopeIds.map((id) => orgNameMap[id] || id).join("、")
      : draft.teamName

    onSave({
      ...draft,
      name:
        draft.name.trim() ||
        `${draft.platformCategory} · ${getModesLabel(draft.modes)} 监测任务`,
      platformCategory: draft.isPublicCross
        ? (draft.selectedExternalCategories || []).join("、") || "外部通用大类"
        : draft.platformCategory,
      teamName: resolvedTeamName,
      channel: getChannelLabel(draft.modes),
      keywords: {
        ...draft.keywords,
        exact: splitWords(exactText),
        related: splitWords(relatedText),
        exclude: splitWords(excludeText),
      },
      isNew: false,
      readOnly: false,
    })
  }

  const hasKoc = draft.modes.includes("koc")
  const hasCid = draft.modes.includes("cid")

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/30 backdrop-blur-[1px]" onClick={onClose} />
      <div className="relative z-10 w-full max-w-[680px] h-full flex flex-col bg-[var(--bg-card)] shadow-2xl border-l border-[var(--border-base)]">
        <header className="h-14 px-5 border-b border-[var(--border-base)] flex items-center justify-between shrink-0">
          <div>
            <h2 className="text-sm font-semibold text-[var(--text-title)]">
              {isReadOnly
                ? "查看任务规则（只读）"
                : draft.isPublicCross
                ? "编辑「跨品类共享」默认外部创意池任务（仅管理员）"
                : task.isNew
                ? "新建团队监测任务"
                : "编辑团队监测任务与自定义门槛"}
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              全站统一每日 06:00 自动巡检 · 支持多选素材模式、AI 自动推荐词表与业务自由调门槛
            </p>
          </div>
          <Button type="button" variant="ghost" size="icon-sm" onClick={onClose}>
            <X size={18} />
          </Button>
        </header>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* 步骤 1：基础信息、适用组织范围与素材模式（多选） */}
          <div className="space-y-3.5">
            <div className="text-sm font-semibold text-[var(--text-title)]">
              步骤 1：任务基础信息、适用组织与素材模式（可多选）
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium text-[var(--text-secondary)]">任务名称</label>
                <input
                  disabled={isReadOnly}
                  value={draft.name}
                  onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
                  placeholder="例如：一马 · 眼膜 KOC+CID 双轨"
                  className="w-full h-9 px-3 rounded-lg border border-[var(--border-base)] bg-white text-sm text-[var(--text-title)] outline-none focus:border-[var(--brand-primary)] disabled:bg-[var(--gray-50)]"
                />
              </div>

              {draft.isPublicCross ? (
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[var(--text-secondary)]">
                    单日择优入池上限（条）
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={100}
                    disabled={isReadOnly}
                    value={draft.dailyCap || 30}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, dailyCap: Number(e.target.value) || 30 }))
                    }
                    className="w-full h-9 px-3 rounded-lg border border-[var(--border-base)] bg-white text-sm text-[var(--text-title)] outline-none focus:border-[var(--brand-primary)]"
                  />
                </div>
              ) : (
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[var(--text-secondary)]">
                    平台标准品类（切换自动触发 AI 推荐词表）
                  </label>
                  <ViralSelect
                    ariaLabel="选择平台标准品类"
                    value={draft.platformCategory}
                    options={PLATFORM_STANDARD_CATEGORIES}
                    onChange={(val) => {
                      if (isReadOnly) return
                      setDraft((d) => ({ ...d, platformCategory: val }))
                      applyAiKeywordsForCategory(val)
                    }}
                    className="w-full"
                  />
                </div>
              )}
            </div>

            {/* 适用团队 / 组织范围（跨品类默认任务改为外部通用大类多选下拉 + 公共共享说明） */}
            {draft.isPublicCross ? (
              <div className="space-y-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[var(--text-secondary)]">
                    适用团队 / 组织范围
                  </label>
                  <div className="rounded-lg border border-[var(--brand-primary-border)] bg-[var(--brand-primary-soft)]/50 px-3.5 py-2 text-xs text-[var(--brand-primary)] font-medium flex items-center gap-2">
                    <Globe size={14} />
                    全公司公共共享（仅管理员可维护，与各业务团队私有数据严格隔离）
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[var(--text-secondary)]">
                    抓取外部通用大类（下拉多选 · 读取「系统配置 → 渠道类目映射表」）
                  </label>
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={
                        <button
                          type="button"
                          disabled={isReadOnly}
                          className="w-full min-h-9 px-3 py-1.5 rounded-lg border border-[var(--border-base)] bg-white text-left text-xs flex items-center justify-between gap-2 hover:border-[var(--gray-300)] focus:border-[var(--brand-primary)] outline-none cursor-pointer disabled:opacity-70"
                        />
                      }
                    >
                      <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                        {(draft.selectedExternalCategories || []).length > 0 ? (
                          (draft.selectedExternalCategories || []).map((catName) => (
                            <span
                              key={catName}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--brand-primary-soft)] text-[var(--brand-primary)] font-medium"
                            >
                              {catName}
                            </span>
                          ))
                        ) : (
                          <span className="text-[var(--text-disabled)]">请选择要抓取的外部通用大类</span>
                        )}
                      </div>
                      <ChevronDown size={14} className="text-[var(--text-secondary)] shrink-0" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start" sideOffset={6} className="w-[420px] max-w-[90vw] p-1.5">
                      <div className="px-2 py-1.5 text-[11px] font-medium text-[var(--text-secondary)] border-b border-[var(--border-light)] mb-1">
                        可多选外部通用大类（已选 {(draft.selectedExternalCategories || []).length} 项）
                      </div>
                      <div className="max-h-60 overflow-y-auto space-y-0.5">
                        {externalGeneralRows.map((row) => {
                          const picked = (draft.selectedExternalCategories || []).includes(row.name)
                          return (
                            <button
                              key={row.id}
                              type="button"
                              onClick={() => {
                                setDraft((d) => {
                                  const cur = d.selectedExternalCategories || []
                                  const next = cur.includes(row.name)
                                    ? cur.filter((x) => x !== row.name)
                                    : [...cur, row.name]
                                  return { ...d, selectedExternalCategories: next }
                                })
                              }}
                              className={cn(
                                "w-full px-2.5 py-2 rounded-md text-left flex items-start gap-2.5 transition-colors cursor-pointer",
                                picked
                                  ? "bg-[var(--brand-primary-soft)]/60"
                                  : "hover:bg-[var(--bg-hover)]"
                              )}
                            >
                              <span
                                className={cn(
                                  "mt-0.5 size-4 rounded border flex items-center justify-center shrink-0",
                                  picked
                                    ? "bg-[var(--brand-primary)] border-[var(--brand-primary)] text-white"
                                    : "border-[var(--gray-300)] bg-white"
                                )}
                              >
                                {picked && <Check size={11} strokeWidth={3} />}
                              </span>
                              <span className="min-w-0 flex-1">
                                <strong className="block text-xs font-semibold text-[var(--text-title)]">
                                  {row.name}
                                </strong>
                                <span className="block text-[11px] text-[var(--text-secondary)] truncate">
                                  达多多：{(row.daduoduoCategories || []).join(" / ")} · 即创：
                                  {(row.jichuangCategories || []).join(" / ")}
                                </span>
                              </span>
                            </button>
                          )
                        })}
                      </div>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            ) : (
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-[var(--text-secondary)]">
                    适用团队 / 组织范围（复用平台组织架构组件）
                  </label>
                  <span className="text-[11px] text-[var(--text-disabled)]">
                    {currentRole.id === "admin"
                      ? "管理员可指定单个或多个组织"
                      : "团队运营默认锁定本组织，防止跨队误建"}
                  </span>
                </div>
                <div className={cn(isReadOnly && "pointer-events-none opacity-75")}>
                  <OrganizationScopeSelector
                    value={draft.orgScopeIds || []}
                    onChange={(nextIds) => setDraft((d) => ({ ...d, orgScopeIds: nextIds }))}
                    allowedScopeIds={allowedScopeIds}
                    organizations={organizationTree}
                    organizationLabel="先马电商组织架构"
                  />
                </div>
              </div>
            )}

            {/* 素材模式（多选卡片） */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--text-secondary)]">
                素材模式（支持单选或 KOC + CID 双轨多选，联动下方门槛配置）
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {MODE_CHOICES.map((opt) => {
                  const checked = draft.modes.includes(opt.id)
                  return (
                    <label
                      key={opt.id}
                      className={cn(
                        "rounded-lg border p-3 flex items-start gap-2.5 transition-colors",
                        isReadOnly ? "cursor-default opacity-80" : "cursor-pointer",
                        checked
                          ? "border-[var(--brand-primary)] bg-[var(--brand-primary-soft)]/50"
                          : "border-[var(--border-base)] bg-white hover:bg-[var(--gray-50)]"
                      )}
                    >
                      <input
                        type="checkbox"
                        disabled={isReadOnly}
                        checked={checked}
                        onChange={() => handleToggleMode(opt.id)}
                        className="mt-0.5 size-4 accent-[var(--brand-primary)]"
                      />
                      <span className="min-w-0">
                        <strong className="block text-xs font-semibold text-[var(--text-title)]">
                          {opt.title}
                        </strong>
                        <span className="block text-[11px] text-[var(--text-secondary)] mt-0.5">
                          {opt.desc}
                        </span>
                      </span>
                    </label>
                  )
                })}
              </div>
            </div>
          </div>

          {/* 步骤 2：词表配置（AI 按品类自动推荐 + 手动修改） */}
          <div className="space-y-3 pt-4 border-t border-[var(--border-light)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-semibold text-[var(--text-title)]">
                步骤 2：匹配词表与排除黑名单（AI 自动推荐 · 可手动修改）
              </div>
              {!isReadOnly && !draft.isPublicCross && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => applyAiKeywordsForCategory(draft.platformCategory)}
                  className="h-7 px-2.5 text-xs text-[var(--brand-primary)] border-[var(--brand-primary-border)] bg-[var(--brand-primary-soft)]/40 shadow-none"
                >
                  <Wand2 size={12} />
                  AI 按品类重新推荐
                </Button>
              )}
            </div>
            <div className="space-y-2.5">
              <div className="space-y-1">
                <label className="text-xs font-medium text-[var(--text-secondary)]">
                  精准词（命中标「精准」，顿号分隔）
                </label>
                <input
                  disabled={isReadOnly}
                  value={exactText}
                  onChange={(e) => setExactText(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-[var(--border-base)] bg-white text-sm text-[var(--text-title)] outline-none focus:border-[var(--brand-primary)] disabled:bg-[var(--gray-50)]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-[var(--text-secondary)]">
                  关联词（命中标「关联」，扩充同品类框架）
                </label>
                <input
                  disabled={isReadOnly}
                  value={relatedText}
                  onChange={(e) => setRelatedText(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-[var(--border-base)] bg-white text-sm text-[var(--text-title)] outline-none focus:border-[var(--brand-primary)] disabled:bg-[var(--gray-50)]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-[var(--text-secondary)]">
                  排除词黑名单（命中直接淘汰不入池）
                </label>
                <input
                  disabled={isReadOnly}
                  value={excludeText}
                  onChange={(e) => setExcludeText(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-[var(--border-base)] bg-white text-sm text-[var(--text-title)] outline-none focus:border-[var(--brand-primary)] disabled:bg-[var(--gray-50)]"
                />
              </div>
            </div>
          </div>

          {/* 步骤 3：达标与重点推荐门槛（预填默认值，业务可自由编辑） */}
          <div className="space-y-3 pt-4 border-t border-[var(--border-light)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-semibold text-[var(--text-title)]">
                步骤 3：达标与重点推荐门槛（预填默认，业务可自由调整）
              </div>
              {!isReadOnly && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={handleResetThresholds}
                  className="h-7 px-2 text-xs text-[var(--text-secondary)] hover:text-[var(--brand-primary)]"
                >
                  <RotateCcw size={12} />
                  一键恢复模式默认
                </Button>
              )}
            </div>

            {hasKoc && (
              <div className="rounded-xl border border-[var(--border-base)] bg-[var(--gray-25)] p-4 space-y-3 text-xs">
                <div className="font-semibold text-[var(--brand-primary)]">
                  达人 KOC 门槛参数（达多多）
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[var(--text-secondary)] block">粉丝上限（低粉门槛，小于）</label>
                    <input
                      disabled={isReadOnly}
                      value={draft.kocThresholds.maxFollowers}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          kocThresholds: { ...d.kocThresholds, maxFollowers: e.target.value },
                        }))
                      }
                      className="w-full h-8 px-2.5 rounded-md border border-[var(--border-base)] bg-white text-xs text-[var(--text-title)] outline-none focus:border-[var(--brand-primary)] disabled:bg-[var(--gray-50)]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[var(--text-secondary)] block">达标点赞下限（≥）</label>
                    <input
                      disabled={isReadOnly}
                      value={draft.kocThresholds.minLikes}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          kocThresholds: { ...d.kocThresholds, minLikes: e.target.value },
                        }))
                      }
                      className="w-full h-8 px-2.5 rounded-md border border-[var(--border-base)] bg-white text-xs text-[var(--text-title)] outline-none focus:border-[var(--brand-primary)] disabled:bg-[var(--gray-50)]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[var(--text-secondary)] block">重点推荐加权条件</label>
                    <input
                      disabled={isReadOnly}
                      value={draft.kocThresholds.featuredLikes}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          kocThresholds: { ...d.kocThresholds, featuredLikes: e.target.value },
                        }))
                      }
                      className="w-full h-8 px-2.5 rounded-md border border-[var(--border-base)] bg-white text-xs text-[var(--text-title)] outline-none focus:border-[var(--brand-primary)] disabled:bg-[var(--gray-50)]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[var(--text-secondary)] block">观察池点赞区间</label>
                    <input
                      disabled={isReadOnly}
                      value={draft.kocThresholds.observeLikes}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          kocThresholds: { ...d.kocThresholds, observeLikes: e.target.value },
                        }))
                      }
                      className="w-full h-8 px-2.5 rounded-md border border-[var(--border-base)] bg-white text-xs text-[var(--text-title)] outline-none focus:border-[var(--brand-primary)] disabled:bg-[var(--gray-50)]"
                    />
                  </div>
                </div>
              </div>
            )}

            {hasCid && (
              <div className="rounded-xl border border-sky-200/80 bg-sky-50/40 p-4 space-y-3 text-xs">
                <div className="font-semibold text-sky-700">
                  广告投放 CID 门槛参数（巨量即创）
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[var(--text-secondary)] block">消耗档位下限（平台估算）</label>
                    <ViralSelect
                      size="sm"
                      ariaLabel="选择消耗档位下限"
                      value={draft.cidThresholds.minSpendTier}
                      options={SPEND_TIER_OPTIONS}
                      onChange={(val) =>
                        !isReadOnly &&
                        setDraft((d) => ({
                          ...d,
                          cidThresholds: { ...d.cidThresholds, minSpendTier: val },
                        }))
                      }
                      className="w-full bg-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[var(--text-secondary)] block">名人/主持人风控策略</label>
                    <ViralSelect
                      size="sm"
                      ariaLabel="选择名人风控策略"
                      value={draft.cidThresholds.celebrityPolicy}
                      options={CELEBRITY_POLICY_OPTIONS}
                      onChange={(val) =>
                        !isReadOnly &&
                        setDraft((d) => ({
                          ...d,
                          cidThresholds: { ...d.cidThresholds, celebrityPolicy: val },
                        }))
                      }
                      className="w-full bg-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[var(--text-secondary)] block">3s 完播率门槛</label>
                    <input
                      disabled={isReadOnly}
                      value={draft.cidThresholds.minPlay3s}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          cidThresholds: { ...d.cidThresholds, minPlay3s: e.target.value },
                        }))
                      }
                      className="w-full h-8 px-2.5 rounded-md border border-[var(--border-base)] bg-white text-xs text-[var(--text-title)] outline-none focus:border-[var(--brand-primary)] disabled:bg-[var(--gray-50)]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[var(--text-secondary)] block">CVR 转化率门槛</label>
                    <input
                      disabled={isReadOnly}
                      value={draft.cidThresholds.minCvr}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          cidThresholds: { ...d.cidThresholds, minCvr: e.target.value },
                        }))
                      }
                      className="w-full h-8 px-2.5 rounded-md border border-[var(--border-base)] bg-white text-xs text-[var(--text-title)] outline-none focus:border-[var(--brand-primary)] disabled:bg-[var(--gray-50)]"
                    />
                  </div>
                </div>
              </div>
            )}

            <div className="rounded-lg border border-[var(--border-light)] bg-[var(--gray-25)] p-3 text-xs space-y-1">
              <span className="font-medium text-[var(--text-title)] flex items-center gap-1">
                <ShieldCheck size={13} className="text-[var(--success)]" />
                系统底层自动清洗底线（自动兜底，无需运营手配）：
              </span>
              {(draft.cleaningRules || []).map((rule) => (
                <div key={rule} className="text-[var(--text-secondary)]">
                  • {rule}
                </div>
              ))}
            </div>
          </div>
        </div>

        <footer className="px-5 py-3.5 border-t border-[var(--border-base)] flex items-center justify-end gap-2 shrink-0">
          <Button type="button" variant="outline" onClick={onClose} className="shadow-none">
            {isReadOnly ? "关闭" : "取消"}
          </Button>
          {!isReadOnly && (
            <Button type="button" onClick={handleSubmit}>
              保存规则并生效
            </Button>
          )}
        </footer>
      </div>
    </div>
  )
}

function ManualImportModal({ onClose, onComplete }) {
  const [templateType, setTemplateType] = useState("daduoduo")
  const [importing, setImporting] = useState(false)
  const [receipt, setReceipt] = useState(null)

  const handleSimulateImport = () => {
    setImporting(true)
    setTimeout(() => {
      setImporting(false)
      setReceipt({
        total: 20,
        deduped: 12,
        qualified: 5,
        observe: 2,
        pendingReview: 1,
        sourceName: templateType === "daduoduo" ? "达多多专业版官方导出 Excel" : "巨量即创清单 JSON/Excel",
      })
    }, 550)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/30 backdrop-blur-[1px]" onClick={onClose} />
      <div className="relative z-10 w-full max-w-lg rounded-xl border border-[var(--border-base)] bg-[var(--bg-card)] shadow-2xl overflow-hidden">
        <header className="px-5 py-4 border-b border-[var(--border-base)] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileSpreadsheet size={18} className="text-[var(--brand-primary)]" />
            <h3 className="text-base font-semibold text-[var(--text-title)]">
              手动导表 / 清单入库（双通道兜底）
            </h3>
          </div>
          <Button type="button" variant="ghost" size="icon-sm" onClick={onClose}>
            <X size={18} />
          </Button>
        </header>

        <div className="p-5 space-y-4">
          {!receipt ? (
            <>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[var(--text-secondary)]">
                  选择入库模板（自动走标准化数据入库契约）
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  {[
                    { id: "daduoduo", title: "模板 A：达多多导出表", desc: "自动解析 19 位抖音链接 + 补年份 + 全量触发口播提取" },
                    { id: "jichuang", title: "模板 B：巨量即创清单", desc: "支持 WorkBuddy 导出的 JSON / 评测表批量入库" },
                  ].map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => setTemplateType(tpl.id)}
                      className={cn(
                        "rounded-lg border p-3 text-left transition-colors cursor-pointer",
                        templateType === tpl.id
                          ? "border-[var(--brand-primary)] bg-[var(--brand-primary-soft)]"
                          : "border-[var(--border-base)] bg-white hover:bg-[var(--gray-50)]"
                      )}
                    >
                      <div className="text-sm font-semibold text-[var(--text-title)]">{tpl.title}</div>
                      <div className="mt-1 text-xs text-[var(--text-secondary)]">{tpl.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-lg border border-dashed border-[var(--gray-300)] bg-[var(--gray-25)] p-6 text-center space-y-2">
                <Upload size={22} className="mx-auto text-[var(--text-secondary)]" />
                <div className="text-sm font-medium text-[var(--text-title)]">
                  点击或拖拽 Excel / JSON 文件到此处
                </div>
                <div className="text-xs text-[var(--text-secondary)]">
                  支持 `.xlsx / .csv / .json` · 自动执行清洗、品类映射、去重与拆解入库
                </div>
              </div>
            </>
          ) : (
            <div className="rounded-xl border border-emerald-200 bg-[var(--success-bg)]/60 p-4 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-[var(--success)]">
                <CheckCircle2 size={17} />
                <span>入库回执：{receipt.sourceName} 处理完成</span>
              </div>
              <div className="grid grid-cols-4 gap-2 text-center">
                <div className="rounded-lg bg-white p-2 border border-emerald-100">
                  <div className="text-xs text-[var(--text-secondary)]">读取行数</div>
                  <div className="text-base font-bold text-[var(--text-title)]">{receipt.total}</div>
                </div>
                <div className="rounded-lg bg-white p-2 border border-emerald-100">
                  <div className="text-xs text-[var(--text-secondary)]">自动去重</div>
                  <div className="text-base font-bold text-[var(--text-secondary)]">{receipt.deduped}</div>
                </div>
                <div className="rounded-lg bg-white p-2 border border-emerald-100">
                  <div className="text-xs text-[var(--text-secondary)]">新入达标</div>
                  <div className="text-base font-bold text-[var(--brand-primary)]">{receipt.qualified}</div>
                </div>
                <div className="rounded-lg bg-white p-2 border border-emerald-100">
                  <div className="text-xs text-[var(--text-secondary)]">待复核</div>
                  <div className="text-base font-bold text-amber-700">{receipt.pendingReview}</div>
                </div>
              </div>
              <p className="text-xs text-[var(--text-body)]">
                其余 {receipt.observe} 条进入「观察与创意参考」池；全部入池达多多素材均已自动触发口播提取。
              </p>
            </div>
          )}
        </div>

        <footer className="px-5 py-3.5 border-t border-[var(--border-base)] flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose} className="shadow-none">
            关闭
          </Button>
          {!receipt ? (
            <Button type="button" disabled={importing} onClick={handleSimulateImport}>
              {importing ? "正在解析与三关去重..." : "模拟上传并查看入库回执"}
            </Button>
          ) : (
            <Button
              type="button"
              onClick={() =>
                onComplete(`已完成手动导表入库（新增达标 ${receipt.qualified} 条，自动去重 ${receipt.deduped} 条）`)
              }
            >
              完成并返回
            </Button>
          )}
        </footer>
      </div>
    </div>
  )
}
