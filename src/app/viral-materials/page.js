"use client"

import { useMemo, useRef, useState } from "react"
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Filter,
  Globe,
  Radar,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  INITIAL_DEDUP_GROUPS,
  INITIAL_MATERIALS,
  INITIAL_TEAM_ACTIONS,
  ROLES,
  TASKS,
} from "./data/mockMaterials"
import ViralSidebar from "./components/ViralSidebar"
import ViralSelect from "./components/ViralSelect"
import MaterialCard from "./components/MaterialCard"
import MaterialDetailDrawer from "./components/MaterialDetailDrawer"
import DedupReviewDrawer from "./components/DedupReviewDrawer"
import CreativeLibraryView from "./components/CreativeLibraryView"
import MonitorTasksView from "./components/MonitorTasksView"
import MyPicksView from "./components/MyPicksView"
import ReviewView from "./components/ReviewView"
import SystemConfigView from "./components/SystemConfigView"
import { GOLDEN_HOOKS, HOT_TOPICS, STORYBOARD_TEMPLATES } from "./data/mockCreativeLibrary"
import {
  INITIAL_API_QUOTA,
  INITIAL_CATEGORY_MAPPINGS,
  INITIAL_CHANNELS,
  INITIAL_CORRECTION_LOGS,
  INITIAL_EXCEPTION_LOGS,
  INITIAL_MONITOR_TASKS,
  INITIAL_PENDING_CATEGORY_MAPPINGS,
} from "./data/mockPhase3Data"

const DISCOVER_TABS = [
  { id: "qualified", label: "已达标推荐" },
  { id: "observe", label: "观察与创意参考" },
  { id: "cross", label: "跨品类共享" },
]

const DEFAULT_FILTERS = {
  matchType: "all",
  category: "all",
  source: "all",
  status: "all",
  hideRisk: false,
  todayOnly: false,
}

const MATCH_TYPE_OPTIONS = [
  { value: "all", label: "全部" },
  { value: "exact", label: "精准匹配" },
  { value: "related", label: "关联匹配" },
  { value: "creative", label: "创意扩搜" },
]

const SOURCE_OPTIONS = [
  { value: "all", label: "全部" },
  { value: "daduoduo", label: "达多多" },
  { value: "jichuang", label: "巨量即创" },
]

const CATEGORY_OPTIONS = [
  { value: "all", label: "全部品类" },
  { value: "personal_care", label: "个护类" },
  { value: "imported_supplements", label: "进口保健品类" },
  { value: "食品饮料", label: "食品饮料" },
  { value: "家用电器", label: "家用电器" },
  { value: "日用家居", label: "日用家居" },
  { value: "母婴用品", label: "母婴用品" },
]

const PAGE_SIZE_OPTIONS = [
  { value: "8", label: "8 条/页" },
  { value: "12", label: "12 条/页" },
  { value: "20", label: "20 条/页" },
]

const GRADE_WEIGHT = { featured: 0, qualified: 1, observe: 2 }

export default function ViralMaterialsPage() {
  const [activeMenu, setActiveMenu] = useState("discover")
  const [tasksInitialTab, setTasksInitialTab] = useState("team")
  const [tasksTabJumpKey, setTasksTabJumpKey] = useState(0)
  const [roleId, setRoleId] = useState("yima_op")
  const [selectedTaskId, setSelectedTaskId] = useState("task_yima_koc")
  const [activeTab, setActiveTab] = useState("qualified")
  const [filters, setFilters] = useState(DEFAULT_FILTERS)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(8)

  // 可变数据状态：素材列表、各团队独立动作台账、疑似同源待审队列、第3阶段联动状态
  const [materials, setMaterials] = useState(INITIAL_MATERIALS)
  const [teamActions, setTeamActions] = useState(INITIAL_TEAM_ACTIONS)
  const [dedupGroups, setDedupGroups] = useState(INITIAL_DEDUP_GROUPS)
  const [monitorTasks, setMonitorTasks] = useState(INITIAL_MONITOR_TASKS)
  const [exceptionLogs, setExceptionLogs] = useState(INITIAL_EXCEPTION_LOGS)
  const [correctionLogs, setCorrectionLogs] = useState(INITIAL_CORRECTION_LOGS)
  const [categoryMappings, setCategoryMappings] = useState(INITIAL_CATEGORY_MAPPINGS)
  const [pendingMappings, setPendingMappings] = useState(INITIAL_PENDING_CATEGORY_MAPPINGS)
  const [channels, setChannels] = useState(INITIAL_CHANNELS)
  const [apiQuota, setApiQuota] = useState(INITIAL_API_QUOTA)
  const [savedCreativeIds, setSavedCreativeIds] = useState(() => new Set(["hk-002", "tpl-003"]))

  // 双抽屉状态（支持从「爆款发现」或「创意拆解库」任意入口打开详情抽屉）
  const [detailMaterialId, setDetailMaterialId] = useState(null)
  const [customDrawerMaterials, setCustomDrawerMaterials] = useState(null)
  const [dedupDrawerOpen, setDedupDrawerOpen] = useState(false)

  // 轻 Toast 提示
  const [toast, setToast] = useState(null)
  const toastTimerRef = useRef(null)

  const currentRole = useMemo(
    () => ROLES.find((r) => r.id === roleId) || ROLES[0],
    [roleId]
  )

  const actorScope = currentRole.teamId
  const currentActionMap = useMemo(
    () => teamActions[actorScope] || {},
    [teamActions, actorScope]
  )

  const showToast = (message, tone = "success") => {
    setToast({ message, tone })
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    toastTimerRef.current = setTimeout(() => {
      setToast(null)
    }, 2600)
  }

  // 切换演示视角角色
  const handleChangeRole = (nextRoleId) => {
    const nextRole = ROLES.find((r) => r.id === nextRoleId) || ROLES[0]
    setRoleId(nextRole.id)
    setSelectedTaskId(nextRole.defaultTaskId)
    setFilters(DEFAULT_FILTERS)
    setDetailMaterialId(null)
    if (!nextRole.canAccessConfig && activeMenu === "config") {
      setActiveMenu("discover")
    }
    showToast(`已切换演示视角：${nextRole.label}`, "info")
  }

  // 切换 Tab 时自动清理跨 Tab 失效的筛选条件，保持 4 个位置稳定不跳动
  const handleChangeTab = (nextTabId) => {
    setActiveTab(nextTabId)
    setDetailMaterialId(null)
    setFilters((prev) => ({
      ...prev,
      matchType: nextTabId === "cross" ? "all" : prev.matchType,
      category: nextTabId !== "cross" && selectedTaskId !== "all" && currentRole.id !== "unassigned" ? "all" : prev.category,
      status: nextTabId === "cross" && prev.status === "abandoned" ? "all" : prev.status,
    }))
  }

  // 当前角色可见的任务下拉选项
  const availableTasks = useMemo(() => {
    if (currentRole.id === "admin") return TASKS
    if (currentRole.id === "yima_op") return TASKS.filter((t) => t.teamId === "yima")
    if (currentRole.id === "xiyou_op") return TASKS.filter((t) => t.teamId === "xiyou")
    return []
  }, [currentRole.id])

  const crossCategoryOptions = useMemo(
    () => [
      { value: "all", label: "全部外部大类" },
      ...categoryMappings
        .filter((m) => m.group === "external_general")
        .map((m) => ({ value: m.name, label: m.name })),
    ],
    [categoryMappings]
  )

  const taskSelectOptions = useMemo(
    () => availableTasks.map((t) => ({ value: t.id, label: t.name })),
    [availableTasks]
  )

  const roleSelectOptions = useMemo(
    () => ROLES.map((r) => ({ value: r.id, label: r.label })),
    []
  )

  const statusSelectOptions = useMemo(() => {
    const base = [
      { value: "all", label: activeTab === "cross" ? "全部" : "全部（隐藏已弃）" },
      { value: "unprocessed", label: "未处理" },
      { value: "selected", label: "已选用" },
      { value: "favorited", label: "已收藏" },
    ]
    if (activeTab !== "cross") {
      base.push({ value: "abandoned", label: "已放弃" })
    }
    return base
  }, [activeTab])

  const isUnassignedRole = currentRole.id === "unassigned"

  // 第 1 条规则：去重待复核严格按所属团队隔离（管理员看全部，无归属不显示）
  const visibleDedupGroups = useMemo(() => {
    if (currentRole.id === "admin") return dedupGroups
    if (currentRole.id === "unassigned") return []
    return dedupGroups.filter((g) => g.teamId === currentRole.teamId)
  }, [dedupGroups, currentRole.id, currentRole.teamId])

  // 当前视角的主池范围（有归属按团队任务隔离；无归属/管理员可见全站公开内容）
  const scopedMaterials = useMemo(() => {
    if (currentRole.id === "unassigned" || selectedTaskId === "all") {
      return materials.filter((m) => m.bucket !== "cross_public")
    }
    return materials.filter((m) => m.taskId === selectedTaskId)
  }, [materials, currentRole.id, selectedTaskId])

  // 三个 Tab 的原始列表（跨品类共享为独立外部公共创意池，不暴露其他内部团队业务数据）
  const tabPools = useMemo(() => {
    const qualified = scopedMaterials.filter((m) => m.bucket === "qualified")
    const observe = scopedMaterials.filter((m) => m.bucket === "observe")
    const cross = materials.filter((m) => m.bucket === "cross_public" && !m.riskTag)
    return { qualified, observe, cross }
  }, [scopedMaterials, materials])

  // 第 1 个筛选位：跨品类或全平台视图显示「品类」，单团队任务 Tab 1/2 显示「匹配类型」
  const useCategorySlot =
    activeTab === "cross" || currentRole.id === "unassigned" || selectedTaskId === "all"

  // 应用精简 4 维筛选 + 今日新增优先 + 重点推荐置顶排序
  const filteredList = useMemo(() => {
    const base = tabPools[activeTab] || []
    return base
      .filter((m) => {
        if (filters.todayOnly && !m.isTodayNew) return false
        if (!useCategorySlot && filters.matchType !== "all" && m.matchType !== filters.matchType) {
          return false
        }
        if (useCategorySlot && filters.category !== "all") {
          if (filters.category === "personal_care") {
            if (!m.category.includes("护肤") && !m.category.includes("个护")) return false
          } else if (filters.category === "imported_supplements") {
            if (!m.category.includes("滋补") && !m.category.includes("保健")) return false
          } else if (m.category !== filters.category) {
            return false
          }
        }
        if (filters.source !== "all" && m.source !== filters.source) return false
        if (filters.hideRisk && m.riskTag) return false

        const st = currentActionMap[m.id]?.status || "unprocessed"
        if (filters.status === "all" && st === "abandoned") return false
        if (filters.status !== "all" && st !== filters.status) return false

        return true
      })
      .sort((a, b) => {
        const newDiff = (b.isTodayNew ? 1 : 0) - (a.isTodayNew ? 1 : 0)
        if (newDiff !== 0) return newDiff
        return (GRADE_WEIGHT[a.grade] ?? 9) - (GRADE_WEIGHT[b.grade] ?? 9)
      })
  }, [tabPools, activeTab, useCategorySlot, filters, currentActionMap])

  // 今日速览统计条（随点击选用/放弃实时联动）
  const todayStats = useMemo(() => {
    const todayNew = scopedMaterials.filter((m) => m.isTodayNew).length
    const pending = scopedMaterials.filter((m) => {
      const st = currentActionMap[m.id]?.status || "unprocessed"
      return st === "unprocessed"
    }).length
    const selectedInScope = scopedMaterials.filter(
      (m) => currentActionMap[m.id]?.status === "selected"
    ).length
    const crossSelected = tabPools.cross.filter(
      (m) => currentActionMap[m.id]?.status === "selected"
    ).length
    return {
      todayNew,
      pending,
      selected: selectedInScope + crossSelected,
    }
  }, [scopedMaterials, tabPools.cross, currentActionMap])

  // 左侧「我的选片」实时计数
  const { selectedCount, favoritedCount } = useMemo(() => {
    const entries = Object.values(currentActionMap)
    return {
      selectedCount: entries.filter((e) => e.status === "selected").length,
      favoritedCount: entries.filter((e) => e.status === "favorited").length,
    }
  }, [currentActionMap])

  // 快捷卡片操作（选用 / 收藏 / 弃：团队内共享协作态并记录操作人）
  const handleQuickAction = (material, nextStatus, isCross) => {
    const existing = currentActionMap[material.id]
    const toggledStatus = existing?.status === nextStatus ? "unprocessed" : nextStatus

    setTeamActions((prev) => {
      const scopeBucket = { ...(prev[actorScope] || {}) }
      if (toggledStatus === "unprocessed") {
        delete scopeBucket[material.id]
      } else {
        scopeBucket[material.id] = {
          status: toggledStatus,
          note: existing?.note || "",
          abandonReason:
            toggledStatus === "abandoned" ? existing?.abandonReason || "快捷标记放弃" : "",
          isCrossCategory: isCross,
          operatorName: currentRole.shortLabel,
          updatedAt: "刚刚",
        }
      }
      return { ...prev, [actorScope]: scopeBucket }
    })

    if (toggledStatus === "unprocessed") {
      showToast("已撤回标记，恢复至团队待处理池", "info")
    } else if (toggledStatus === "selected") {
      showToast(
        isCross
          ? "已选用至本队选片库（自动标「跨品类借鉴」，独立记账）"
          : "已标记为「已选用」，并同步更新今日统计",
        "success"
      )
    } else if (toggledStatus === "favorited") {
      showToast("已加入个人「我的选片」收藏夹", "success")
    } else if (toggledStatus === "abandoned") {
      showToast("已按团队弃用并从默认列表收起（同组可在「采用状态 → 已放弃」撤回）", "info")
    }
  }

  // 详情抽屉提交完整反馈
  const handleSaveFeedback = (material, payload) => {
    setTeamActions((prev) => {
      const scopeBucket = { ...(prev[actorScope] || {}) }
      scopeBucket[material.id] = {
        ...payload,
        operatorName: currentRole.shortLabel,
        updatedAt: "刚刚",
      }
      return { ...prev, [actorScope]: scopeBucket }
    })

    if (payload.status === "selected") {
      showToast(
        payload.isCrossCategory
          ? "已登记跨品类选用（记入本团队账本）"
          : "已保存「已选用」及借鉴点反馈",
        "success"
      )
    } else if (payload.status === "favorited") {
      showToast("已保存至收藏夹", "success")
    } else {
      showToast(`已按团队弃用（原因：${payload.abandonReason}），可在「已放弃」中撤回`, "info")
    }
  }

  // 即创偶发缺原片 -> 模拟补传成功
  const handleUploadVideoSuccess = (materialId) => {
    setMaterials((prev) =>
      prev.map((m) =>
        m.id === materialId
          ? {
              ...m,
              hasLocalVideo: true,
              dedupStatus: "三关去重通过 · 已补录本地原片至站内播放器",
            }
          : m
      )
    )
    showToast("本地原片补录成功！已自动切换至站内完整播放器", "success")
  }

  // 达多多链接标记失效 / 补链
  const handleUpdateDouyinLink = (materialId, { toggleInvalid, newUrl }) => {
    setMaterials((prev) =>
      prev.map((m) => {
        if (m.id !== materialId) return m
        if (newUrl) {
          return { ...m, douyinUrl: newUrl, linkInvalid: false }
        }
        if (toggleInvalid) {
          return { ...m, linkInvalid: !m.linkInvalid }
        }
        return m
      })
    )
    if (newUrl) {
      showToast("已更新抖音原视频链接并恢复有效状态", "success")
    } else {
      showToast("已更新该条抖音原链有效性状态", "info")
    }
  }

  // 疑似同源待复核裁决
  const handleDecideDedupGroup = (groupId, decision) => {
    const target = dedupGroups.find((g) => g.id === groupId)
    if (!target) return

    setDedupGroups((prev) => prev.filter((g) => g.id !== groupId))

    if (decision === "keep_new" && target.materialToAdd) {
      setMaterials((prev) => {
        if (prev.some((m) => m.id === target.materialToAdd.id)) return prev
        return [target.materialToAdd, ...prev]
      })
      showToast(
        `已保留为新钩子并独立入库「${target.teamName} · 已达标推荐」`,
        "success"
      )
    } else {
      const baseId = target.baseMaterial.id
      let nextAppearCount = 2
      setMaterials((prev) =>
        prev.map((m) => {
          if (m.id !== baseId) return m
          const nextMerged = (m.mergedCount || 0) + 1
          nextAppearCount = nextMerged + 1
          return {
            ...m,
            mergedCount: nextMerged,
            dedupStatus: `已归并 ${nextMerged} 条重复版本 · 累计出现 ${nextAppearCount} 次（最近活跃：刚刚）`,
          }
        })
      )
      showToast(
        `已确认为重复并归并至老片（累计出现 ${nextAppearCount} 次，可在老片详情「去重状态」查看）`,
        "info"
      )
    }
  }

  const hasActiveFilter =
    (useCategorySlot ? filters.category !== "all" : filters.matchType !== "all") ||
    filters.source !== "all" ||
    filters.status !== "all" ||
    filters.hideRisk ||
    filters.todayOnly

  const drawerMaterials = customDrawerMaterials || filteredList
  const detailIndex = useMemo(
    () => drawerMaterials.findIndex((m) => m.id === detailMaterialId),
    [drawerMaterials, detailMaterialId]
  )

  const defaultCreativeCategory =
    currentRole.id === "yima_op"
      ? "personal_care"
      : currentRole.id === "xiyou_op"
      ? "imported_supplements"
      : "all"

  const creativeTotalCount =
    GOLDEN_HOOKS.length + HOT_TOPICS.length + STORYBOARD_TEMPLATES.length

  const pendingExceptionCount = useMemo(
    () =>
      currentRole.id === "unassigned"
        ? 0
        : exceptionLogs.filter((ex) => ex.status === "pending").length,
    [exceptionLogs, currentRole.id]
  )

  const totalPages = Math.max(1, Math.ceil(filteredList.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const pagedList = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return filteredList.slice(start, start + pageSize)
  }, [filteredList, safePage, pageSize])

  return (
    <div className="h-[calc(100vh-56px)] flex overflow-hidden bg-[var(--bg-body)]">
      {/* 独立左侧轻导航栏（240px，固定不随右侧滚动，含全模块统一演示视角） */}
      <ViralSidebar
        activeMenu={activeMenu}
        onSelectMenu={(menu) => {
          if (menu === "tasks") {
            setTasksInitialTab("team")
          }
          setActiveMenu(menu)
          setDetailMaterialId(null)
          setCustomDrawerMaterials(null)
        }}
        onOpenExceptions={() => {
          setTasksInitialTab("exceptions")
          setTasksTabJumpKey((k) => k + 1)
          setActiveMenu("tasks")
          setDetailMaterialId(null)
          setCustomDrawerMaterials(null)
        }}
        canAccessConfig={currentRole.canAccessConfig}
        myPicksCount={selectedCount + favoritedCount}
        selectedCount={selectedCount}
        favoritedCount={favoritedCount}
        creativeTotalCount={creativeTotalCount}
        pendingExceptionCount={pendingExceptionCount}
        roleId={roleId}
        roleOptions={roleSelectOptions}
        onChangeRole={handleChangeRole}
      />

      {/* 右侧主工作区（独立滚动，顶栏吸顶） */}
      <div className="flex-1 min-w-0 h-full overflow-y-auto flex flex-col">
        {/* 顶栏：仅「爆款发现」与「效果复盘」展示任务切换与今日速览，其余独立页保持首屏极简 */}
        {(activeMenu === "discover" || activeMenu === "review") && (
          <header className="sticky top-0 z-20 px-6 py-3 bg-[var(--bg-card-glass)] border-b border-[var(--border-base)] flex flex-wrap items-center justify-between gap-3 backdrop-blur-md">
          <div className="flex flex-wrap items-center gap-3">
            {currentRole.hasTeamTaskDropdown ? (
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-[var(--text-secondary)]">
                  监测任务
                </span>
                <ViralSelect
                  ariaLabel="切换监测任务"
                  icon={Radar}
                  value={selectedTaskId}
                  options={taskSelectOptions}
                  onChange={(val) => {
                    setSelectedTaskId(val)
                    setDetailMaterialId(null)
                    setFilters(DEFAULT_FILTERS)
                  }}
                  contentClassName="min-w-[260px]"
                />
              </div>
            ) : (
              <div className="h-9 px-3 rounded-lg border border-sky-200 bg-[var(--info-bg)] text-sky-700 inline-flex items-center gap-2 text-sm font-medium">
                <Globe size={15} />
                <span>全平台全部公开内容</span>
              </div>
            )}
          </div>

          {/* 右侧：今日速览（点击「今日新增 / 待处理」一键快捷筛选） / 拆解库资产概览条 */}
          {activeMenu === "discover" && (
            <div className="hidden sm:flex items-center gap-1.5 h-9 px-2 rounded-lg border border-[var(--border-light)] bg-[var(--gray-50)] text-sm">
              <button
                type="button"
                onClick={() => {
                  setFilters((f) => ({ ...f, todayOnly: !f.todayOnly }))
                  setPage(1)
                }}
                title="点击一键仅看今日 06:00 新入池素材"
                className={cn(
                  "h-7 px-2.5 rounded-md inline-flex items-center gap-1.5 text-xs font-medium transition-colors cursor-pointer",
                  filters.todayOnly
                    ? "bg-[var(--brand-primary)] text-white"
                    : "text-[var(--text-secondary)] hover:bg-white hover:text-[var(--text-title)]"
                )}
              >
                <span>今日新增</span>
                <strong className={cn("font-semibold", filters.todayOnly ? "text-white" : "text-[var(--text-title)]")}>
                  {todayStats.todayNew}
                </strong>
              </button>
              <span className="text-[var(--gray-300)]">|</span>
              <button
                type="button"
                onClick={() => {
                  setFilters((f) => ({
                    ...f,
                    status: f.status === "unprocessed" ? "all" : "unprocessed",
                  }))
                  setPage(1)
                }}
                title="点击一键仅看待处理素材"
                className={cn(
                  "h-7 px-2.5 rounded-md inline-flex items-center gap-1.5 text-xs font-medium transition-colors cursor-pointer",
                  filters.status === "unprocessed"
                    ? "bg-amber-600 text-white"
                    : "text-[var(--text-secondary)] hover:bg-white hover:text-[var(--text-title)]"
                )}
              >
                <span>待处理</span>
                <strong className={cn("font-semibold", filters.status === "unprocessed" ? "text-white" : "text-amber-700")}>
                  {todayStats.pending}
                </strong>
              </button>
              <span className="text-[var(--gray-300)]">|</span>
              <span className="px-2 text-xs text-[var(--text-secondary)]">
                已选用{" "}
                <strong className="font-semibold text-[var(--brand-primary)]">
                  {todayStats.selected}
                </strong>
              </span>
            </div>
          )}

          {activeMenu === "creative-library" && (
            <div className="hidden sm:flex items-center gap-3 h-9 px-3.5 rounded-lg border border-[var(--border-light)] bg-[var(--gray-50)] text-sm">
              <span className="text-[var(--text-secondary)]">
                黄金钩子{" "}
                <strong className="font-semibold text-[var(--brand-primary)]">
                  {GOLDEN_HOOKS.length}
                </strong>
              </span>
              <span className="text-[var(--gray-300)]">|</span>
              <span className="text-[var(--text-secondary)]">
                高频痛点{" "}
                <strong className="font-semibold text-[var(--text-title)]">
                  {HOT_TOPICS.length}
                </strong>
              </span>
              <span className="text-[var(--gray-300)]">|</span>
              <span className="text-[var(--text-secondary)]">
                分镜模板{" "}
                <strong className="font-semibold text-[var(--text-title)]">
                  {STORYBOARD_TEMPLATES.length}
                </strong>
              </span>
            </div>
          )}
          </header>
        )}

        {/* 主体内容：6 大模块全量实装（爆款发现 / 创意拆解库 / 监测任务 / 我的选片 / 效果复盘 / 系统配置） */}
        {activeMenu === "creative-library" ? (
          <CreativeLibraryView
            key={roleId}
            defaultCategory={defaultCreativeCategory}
            isUnassignedRole={isUnassignedRole}
            allMaterials={materials}
            savedIds={savedCreativeIds}
            onToggleSaveCreative={(id, label) => {
              setSavedCreativeIds((prev) => {
                const next = new Set(prev)
                if (next.has(id)) {
                  next.delete(id)
                  showToast(`已取消收藏「${label}」`, "info")
                } else {
                  next.add(id)
                  showToast(`已收藏「${label}」至「我的选片 → 收藏的钩子与模板」`, "success")
                }
                return next
              })
            }}
            onRecordCorrection={(entry) => {
              setCorrectionLogs((prev) => [
                {
                  id: `cor_${Date.now()}`,
                  time: "刚刚",
                  operator: currentRole.shortLabel,
                  reviewStatus: "pending",
                  status: "待处理",
                  ...entry,
                },
                ...prev,
              ])
            }}
            onOpenRelatedMaterials={(linkedList, firstId) => {
              setCustomDrawerMaterials(linkedList)
              setDetailMaterialId(firstId)
            }}
            onShowToast={showToast}
          />
        ) : activeMenu === "tasks" ? (
          <MonitorTasksView
            key={`tasks-${tasksInitialTab}-${tasksTabJumpKey}`}
            currentRole={currentRole}
            tasks={monitorTasks}
            exceptions={exceptionLogs}
            categoryMappings={categoryMappings}
            initialTab={tasksInitialTab}
            onSaveTask={(updated) => {
              setMonitorTasks((prev) => {
                const exists = prev.some((t) => t.id === updated.id)
                return exists
                  ? prev.map((t) => (t.id === updated.id ? updated : t))
                  : [updated, ...prev]
              })
              showToast(`已保存监测任务「${updated.name}」，规则立即生效`, "success")
            }}
            onToggleTask={(taskId) => {
              setMonitorTasks((prev) =>
                prev.map((t) => (t.id === taskId ? { ...t, enabled: !t.enabled } : t))
              )
              showToast("已更新该监测任务启停状态", "info")
            }}
            onRunTaskNow={(task) => {
              setMonitorTasks((prev) =>
                prev.map((t) =>
                  t.id === task.id
                    ? { ...t, lastRunAt: "刚刚", lastRunSummary: "手动巡检完成 · 已按最新规则刷新入池" }
                    : t
                )
              )
              showToast(`任务「${task.name}」已完成一次增量巡检`, "success")
            }}
            onRetryException={(exId) => {
              setExceptionLogs((prev) =>
                prev.map((ex) =>
                  ex.id === exId
                    ? { ...ex, status: "resolved", actionLabel: "补跑已成功" }
                    : ex
                )
              )
              showToast("异常补跑成功，原片已同步入库", "success")
            }}
            onImportComplete={(summaryMsg) => showToast(summaryMsg, "success")}
            onShowToast={showToast}
          />
        ) : activeMenu === "my-picks" ? (
          <MyPicksView
            currentRole={currentRole}
            allMaterials={materials}
            actionMap={currentActionMap}
            savedCreativeIds={savedCreativeIds}
            onOpenMaterial={(m) => {
              setCustomDrawerMaterials([m])
              setDetailMaterialId(m.id)
            }}
            onQuickAction={handleQuickAction}
            onShowToast={showToast}
          />
        ) : activeMenu === "review" ? (
          <ReviewView
            currentRole={currentRole}
            scopedMaterials={scopedMaterials}
            crossMaterials={tabPools.cross}
            actionMap={currentActionMap}
            correctionLogs={correctionLogs}
            onOpenMaterial={(m) => {
              setCustomDrawerMaterials([m])
              setDetailMaterialId(m.id)
            }}
            onRestoreAbandoned={(m) => handleQuickAction(m, "abandoned", false)}
            onNavigateTasks={() => setActiveMenu("tasks")}
          />
        ) : activeMenu === "config" && currentRole.canAccessConfig ? (
          <SystemConfigView
            channels={channels}
            apiQuota={apiQuota}
            categoryMappings={categoryMappings}
            pendingMappings={pendingMappings}
            correctionLogs={correctionLogs}
            onToggleChannel={(chId) => {
              setChannels((prev) =>
                prev.map((c) => (c.id === chId ? { ...c, enabled: !c.enabled } : c))
              )
              showToast("已更新数据源通道开关状态", "info")
            }}
            onUpdateApiLimit={(nextLimit) => {
              setApiQuota((prev) => ({ ...prev, dailyLimit: nextLimit }))
              showToast(`已更新阿里云解析 API 每日调用上限为 ${nextLimit.toLocaleString()} 次/日`, "success")
            }}
            onUpdateCategoryMapping={(rowId, patch) => {
              setCategoryMappings((prev) =>
                prev.map((row) => (row.id === rowId ? { ...row, ...patch } : row))
              )
              showToast("已保存渠道类目映射调整，次日 06:00 巡检与筛选框即时生效", "success")
            }}
            onAddCategoryMapping={(newRow) => {
              setCategoryMappings((prev) => [...prev, newRow])
              showToast(`已新增渠道类目映射「${newRow.name}」`, "success")
            }}
            onUpdateCorrectionStatus={(logId, reviewStatus) => {
              setCorrectionLogs((prev) =>
                prev.map((item) =>
                  item.id === logId
                    ? {
                        ...item,
                        reviewStatus,
                        status:
                          reviewStatus === "adopted"
                            ? "已采纳写回规则"
                            : "已忽略（按个案保留）",
                      }
                    : item
                )
              )
              showToast(
                reviewStatus === "adopted"
                  ? "已采纳该纠偏样例并写入词表 / Prompt 调优队列"
                  : "已忽略该条纠偏（仅保留本次页面修改，不改动全局规则）",
                reviewStatus === "adopted" ? "success" : "info"
              )
            }}
            onConfirmMapping={(mapId, targetCategory) => {
              const item = pendingMappings.find((p) => p.id === mapId)
              if (item) {
                setCategoryMappings((prev) =>
                  prev.map((row) => {
                    if (row.name !== targetCategory) return row
                    const isJichuang = item.source.includes("即创")
                    const key = isJichuang ? "jichuangCategories" : "daduoduoCategories"
                    const existing = row[key] || []
                    if (existing.includes(item.rawCategory)) return row
                    return { ...row, [key]: [...existing, item.rawCategory] }
                  })
                )
              }
              setPendingMappings((prev) => prev.filter((p) => p.id !== mapId))
              showToast(
                `已确认「${item?.rawCategory || ""} → ${targetCategory}」并永久写入上方渠道类目映射总表`,
                "success"
              )
            }}
            onShowToast={showToast}
          />
        ) : (
          <div className="p-6 space-y-4 max-w-[1440px] w-full mx-auto">
            {/* 动态顶部提醒条：疑似同源待复核（按所属团队严格隔离，0 组或无归属时自动隐藏） */}
            {visibleDedupGroups.length > 0 && (
              <div className="rounded-xl border border-amber-300/80 bg-[var(--warning-bg)] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-amber-500/15 text-amber-700 flex items-center justify-center shrink-0">
                    <AlertTriangle size={16} />
                  </div>
                  <div className="text-sm text-amber-950 leading-snug">
                    <strong className="font-semibold">疑似同源待复核：</strong>
                    发现{" "}
                    <strong className="font-semibold text-amber-800">{visibleDedupGroups.length}</strong>{" "}
                    组疑似「换前 3 秒钩子」的相似素材（口播相似度 45%–79%），待人工确认保留或归并。
                  </div>
                </div>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setDedupDrawerOpen(true)}
                  className="bg-amber-600 hover:bg-amber-700 text-white shadow-none"
                >
                  <span>立即左右对照处理</span>
                  <ArrowRight size={14} />
                </Button>
              </div>
            )}

            {/* 3 个常驻 Tab + 跨品类轻提示 */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center p-1 rounded-lg border border-[var(--border-base)] bg-[var(--bg-card)]">
                {DISCOVER_TABS.map((tab) => {
                  const isActive = activeTab === tab.id
                  const count = tabPools[tab.id]?.length || 0
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => handleChangeTab(tab.id)}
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
                        {count}
                      </span>
                    </button>
                  )
                })}
              </div>

              {activeTab === "cross" && (
                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border-base)] bg-[var(--bg-card)] text-xs text-[var(--text-secondary)]">
                  <Sparkles size={14} className="text-[var(--brand-primary)] shrink-0" />
                  <span>
                    外部非本司品类公共创意池（管理员默认任务每日 06:00 择优更新 · 支持
                    <strong className="text-[var(--text-title)]">跨品类借鉴</strong>与
                    <strong className="text-[var(--text-title)]">收藏</strong>，已隐藏放弃）
                  </span>
                </div>
              )}
            </div>

            {/* 精简固定 4 项筛选条（三 Tab 位置完全对齐不跳动，今日新增与重点推荐默认置顶） */}
            <div className="rounded-xl border border-[var(--border-base)] bg-[var(--bg-card)] px-4 py-3 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-secondary)] mr-1">
                <SlidersHorizontal size={15} />
                筛选
              </span>

              {/* 位置 1：本队 Tab 放「匹配类型」，跨品类 / 全平台放「品类」 */}
              {useCategorySlot ? (
                <ViralSelect
                  size="sm"
                  ariaLabel="筛选品类"
                  prefix="品类"
                  value={filters.category}
                  options={activeTab === "cross" ? crossCategoryOptions : CATEGORY_OPTIONS}
                  active={filters.category !== "all"}
                  onChange={(val) => setFilters((f) => ({ ...f, category: val }))}
                />
              ) : (
                <ViralSelect
                  size="sm"
                  ariaLabel="筛选匹配类型"
                  prefix="匹配类型"
                  value={filters.matchType}
                  options={MATCH_TYPE_OPTIONS}
                  active={filters.matchType !== "all"}
                  onChange={(val) => setFilters((f) => ({ ...f, matchType: val }))}
                />
              )}

              {/* 位置 2：来源 */}
              <ViralSelect
                size="sm"
                ariaLabel="筛选来源渠道"
                prefix="来源"
                value={filters.source}
                options={SOURCE_OPTIONS}
                active={filters.source !== "all"}
                onChange={(val) => setFilters((f) => ({ ...f, source: val }))}
              />

              {/* 位置 3：采用状态 */}
              <ViralSelect
                size="sm"
                ariaLabel="筛选采用状态"
                prefix="采用状态"
                value={filters.status}
                options={statusSelectOptions}
                active={filters.status !== "all"}
                onChange={(val) => setFilters((f) => ({ ...f, status: val }))}
              />

              {/* 位置 4：隐藏待核风险轻开关 */}
              <Button
                type="button"
                variant="outline"
                size="sm"
                aria-pressed={filters.hideRisk}
                onClick={() => setFilters((f) => ({ ...f, hideRisk: !f.hideRisk }))}
                className={cn(
                  "h-8 px-3 text-xs font-medium shadow-none",
                  filters.hideRisk
                    ? "border-[var(--brand-primary)] bg-[var(--brand-primary-soft)] text-[var(--brand-primary)] hover:bg-[var(--camellia-alpha-14)]"
                    : "border-[var(--border-base)] bg-[var(--bg-card)] text-[var(--text-body)] hover:bg-[var(--gray-50)]"
                )}
              >
                <ShieldCheck size={14} />
                隐藏待核风险
              </Button>

              {hasActiveFilter && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setFilters(DEFAULT_FILTERS)}
                  className="ml-auto text-[var(--brand-primary)] hover:text-[var(--brand-primary-hover)] hover:bg-[var(--brand-primary-soft)]"
                >
                  <RotateCcw size={13} />
                  重置筛选
                </Button>
              )}
            </div>

            {/* 极简 3 行 9:16 竖版视频卡片墙（响应式 3-4 列） */}
            {filteredList.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--border-base)] bg-[var(--bg-card)] py-16 px-6 text-center">
                <div className="w-12 h-12 rounded-xl bg-[var(--gray-100)] text-[var(--text-secondary)] mx-auto mb-3 flex items-center justify-center">
                  <Filter size={20} />
                </div>
                <p className="text-sm font-medium text-[var(--text-title)]">
                  当前筛选条件下暂无匹配素材
                </p>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  可尝试清空筛选条件或切换其他 Tab 查看更多爆款。
                </p>
                {hasActiveFilter && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setFilters(DEFAULT_FILTERS)}
                    className="mt-4"
                  >
                    清空全部筛选
                  </Button>
                )}
              </div>
            ) : (
              <div className="space-y-5 pb-8">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {pagedList.map((material) => (
                    <MaterialCard
                      key={material.id}
                      material={material}
                      actionState={currentActionMap[material.id]}
                      isCrossCategoryTab={activeTab === "cross"}
                      isUnassignedRole={isUnassignedRole}
                      onOpenDetail={(m) => setDetailMaterialId(m.id)}
                      onQuickAction={handleQuickAction}
                    />
                  ))}
                </div>

                {/* 底部分页栏（对齐素材库标准分页样式） */}
                <div className="flex flex-col gap-3 border-t border-[var(--border-base)] pt-4 sm:flex-row sm:items-center sm:justify-between">
                  <span className="text-sm text-[var(--text-secondary)]">
                    共 <strong className="font-medium text-[var(--text-title)]">{filteredList.length}</strong> 条素材
                  </span>
                  <div className="flex items-center gap-2">
                    <ViralSelect
                      size="sm"
                      ariaLabel="每页素材数量"
                      value={String(pageSize)}
                      options={PAGE_SIZE_OPTIONS}
                      onChange={(val) => {
                        setPageSize(Number(val))
                        setPage(1)
                      }}
                      align="end"
                      contentClassName="min-w-[120px]"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="icon-sm"
                      aria-label="上一页"
                      title="上一页"
                      disabled={safePage <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="shadow-none"
                    >
                      <ChevronLeft size={16} />
                    </Button>
                    <span className="min-w-14 text-center text-sm text-[var(--text-body)]">
                      {safePage} / {totalPages}
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon-sm"
                      aria-label="下一页"
                      title="下一页"
                      disabled={safePage >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      className="shadow-none"
                    >
                      <ChevronRight size={16} />
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 抽屉 ①：素材详情与原片回看（同时服务「爆款发现」与「创意拆解库」） */}
      <MaterialDetailDrawer
        isOpen={detailIndex !== -1}
        materials={drawerMaterials}
        currentIndex={detailIndex}
        actionMap={currentActionMap}
        isCrossCategoryTab={activeMenu === "discover" && activeTab === "cross"}
        isUnassignedRole={isUnassignedRole}
        onClose={() => {
          setDetailMaterialId(null)
          setCustomDrawerMaterials(null)
        }}
        onNavigateIndex={(nextIdx) => {
          const nextItem = drawerMaterials[nextIdx]
          if (nextItem) setDetailMaterialId(nextItem.id)
        }}
        onSaveFeedback={handleSaveFeedback}
        onUploadVideoSuccess={handleUploadVideoSuccess}
        onUpdateDouyinLink={handleUpdateDouyinLink}
        onShowToast={showToast}
      />

      {/* 抽屉 ②：疑似同源待复核左右对照抽屉 */}
      <DedupReviewDrawer
        isOpen={dedupDrawerOpen}
        groups={visibleDedupGroups}
        onClose={() => setDedupDrawerOpen(false)}
        onDecideGroup={handleDecideDedupGroup}
      />

      {/* 轻量浮动 Toast */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[120] pointer-events-none">
          <div
            role="status"
            className="px-4 py-3 rounded-lg bg-[var(--gray-900)] text-sm text-white shadow-xl inline-flex items-center gap-2"
          >
            <CheckCircle2
              size={15}
              style={{
                color: toast.tone === "success" ? "#4ADE80" : "#38BDF8",
              }}
            />
            <span>{toast.message}</span>
          </div>
        </div>
      )}
    </div>
  )
}
