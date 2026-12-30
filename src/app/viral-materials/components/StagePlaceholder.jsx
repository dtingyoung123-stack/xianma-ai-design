"use client"

import { ArrowLeft, Radar, BookmarkCheck, BarChart3, Settings2, Clock } from "lucide-react"
import { Button } from "@/components/ui/button"

const PLACEHOLDER_META = {
  tasks: {
    title: "监测任务",
    stageLabel: "原型第 3 阶段交付",
    icon: Radar,
    summary: "用于管理团队 KOC / 广告 CID 监测任务、单任务规则微调、手动导表入库及 E01–E07 异常补跑。",
    highlights: [
      "Tab 1 团队任务：先选「达人 KOC」或「广告 CID」模式，自动带出对应渠道与清洗规则",
      "Tab 2 个人任务（V1.1 开放占位）",
      "Tab 3 异常监控与补跑 + 顶部手动导表/清单入库弹窗",
    ],
  },
  "my-picks": {
    title: "我的选片",
    stageLabel: "原型第 3 阶段交付",
    icon: BookmarkCheck,
    summary: "集中管理当前视角的收藏分组、已选用素材（含跨品类借鉴标识）与一键导出交接清单。",
    highlights: [
      "我的收藏分组与已选用清单独立视图",
      "跨品类选用自动标记「跨品类借鉴」，各队台账严格隔离",
      "一键导出已选用 Excel 或复制编导/剪辑交接说明",
    ],
  },
  review: {
    title: "效果复盘",
    stageLabel: "原型第 3 阶段交付",
    icon: BarChart3,
    summary: "统计 V1.0 真实选用率、放弃原因分布与采用明细回查，并预留二期自有成片与投放关联位。",
    highlights: [
      "严格口径：仅浏览/收藏不计入实际采用",
      "放弃原因分布图表，反哺词表与规则阈值迭代",
      "二期自有成片与投放表现关联预留区",
    ],
  },
  config: {
    title: "系统配置（平台管理员）",
    stageLabel: "原型第 3 阶段交付",
    icon: Settings2,
    summary: "仅平台管理员可见：数据源轻运维健康灯、跨品类共享默认准入线、三关去重阈值与行业预置模板管理。",
    highlights: [
      "Tab 1 数据源运维与开关（达多多 / 巨量即创健康灯、原片落盘开关）",
      "Tab 2 公共规则与阈值（KOC / CID 通用清洗底线、三关去重校准参数）",
    ],
  },
}

export default function StagePlaceholder({ menuId, onBackToDiscover, selectedCount, favoritedCount }) {
  const meta = PLACEHOLDER_META[menuId] || PLACEHOLDER_META.tasks
  const Icon = meta.icon

  return (
    <div className="flex-1 p-6 md:p-8">
      <div className="max-w-2xl mx-auto mt-6 rounded-xl border border-[var(--border-base)] bg-[var(--bg-card)] p-7 shadow-[var(--shadow-control)]">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-lg flex items-center justify-center shrink-0 bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]">
            <Icon size={20} />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-[var(--text-title)]">
                {meta.title}
              </h2>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-[var(--gray-100)] text-[var(--text-secondary)]">
                <Clock size={12} />
                {meta.stageLabel}
              </span>
            </div>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              当前优先验收「第 1 阶段 · 爆款发现核心选片主战场」，本页将于后续阶段展开。
            </p>
          </div>
        </div>

        <p className="mt-5 text-sm leading-relaxed text-[var(--text-body)]">
          {meta.summary}
        </p>

        {menuId === "my-picks" && (
          <div className="mt-4 rounded-lg border border-[var(--brand-primary-border)] bg-[var(--brand-primary-soft)] px-4 py-3 flex items-center gap-6 text-sm text-[var(--text-title)]">
            <span>
              当前视角实时台账：已选用 <strong className="text-[var(--brand-primary)]">{selectedCount}</strong> 条
            </span>
            <span>
              已收藏 <strong>{favoritedCount}</strong> 条
            </span>
          </div>
        )}

        <div className="mt-5 rounded-lg border border-[var(--border-light)] bg-[var(--gray-50)] p-4">
          <div className="text-sm font-medium text-[var(--text-title)] mb-2">
            规划内容要点
          </div>
          <ul className="space-y-1.5 text-sm text-[var(--text-secondary)]">
            {meta.highlights.map((line) => (
              <li key={line} className="flex items-start gap-2">
                <span className="mt-2 w-1.5 h-1.5 rounded-full shrink-0 bg-[var(--brand-primary)]" />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-6">
          <Button type="button" onClick={onBackToDiscover}>
            <ArrowLeft size={15} />
            返回「爆款发现」主战场
          </Button>
        </div>
      </div>
    </div>
  )
}
