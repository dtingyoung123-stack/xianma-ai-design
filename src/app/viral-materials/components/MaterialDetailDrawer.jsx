"use client"

import { useEffect, useMemo, useState } from "react"
import {
  X,
  ChevronUp,
  ChevronDown,
  Play,
  Pause,
  Volume2,
  VolumeX,
  ExternalLink,
  AlertTriangle,
  Upload,
  CheckCircle2,
  Copy,
  Sparkles,
  ShieldCheck,
  Clock,
  Star,
  Check,
  Link2Off,
  Link2,
  Info,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { ABANDON_REASONS } from "../data/mockMaterials"

function formatTime(sec) {
  const s = Math.max(0, Math.floor(sec))
  const mm = String(Math.floor(s / 60)).padStart(2, "0")
  const ss = String(s % 60).padStart(2, "0")
  return `${mm}:${ss}`
}

function DrawerContent({
  material,
  actionState,
  isCrossCategoryTab,
  isUnassignedRole = false,
  onSaveFeedback,
  onUploadVideoSuccess,
  onUpdateDouyinLink,
  onShowToast,
}) {
  // 播放器状态（即创完整原片态）
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentSec, setCurrentSec] = useState(0)
  const [playbackRate, setPlaybackRate] = useState(1)
  const [isMuted, setIsMuted] = useState(false)

  // 即创缺原片补传模拟
  const [uploading, setUploading] = useState(false)

  // 达多多补链面板
  const [showFixLink, setShowFixLink] = useState(false)
  const [customLink, setCustomLink] = useState(material.douyinUrl || "")

  // 反馈表单状态
  const [draftStatus, setDraftStatus] = useState(
    isUnassignedRole
      ? "favorited"
      : actionState?.status && !(isCrossCategoryTab && actionState.status === "abandoned")
      ? actionState.status
      : "selected"
  )
  const [draftNote, setDraftNote] = useState(actionState?.note || "")
  const [draftReason, setDraftReason] = useState(actionState?.abandonReason || "")
  const [reasonError, setReasonError] = useState(false)

  // 播放进度定时器
  useEffect(() => {
    if (!isPlaying || !material.hasLocalVideo) return undefined
    const intervalMs = 200
    const timer = setInterval(() => {
      setCurrentSec((prev) => {
        const next = prev + (intervalMs / 1000) * playbackRate
        if (next >= material.durationSec) {
          setIsPlaying(false)
          return material.durationSec
        }
        return next
      })
    }, intervalMs)
    return () => clearInterval(timer)
  }, [isPlaying, playbackRate, material.durationSec, material.hasLocalVideo])

  // 当前播放秒数对应的分镜
  const activeSceneIndex = useMemo(() => {
    const scenes = material.storyboard || []
    const idx = scenes.findIndex(
      (scene) => currentSec >= scene.startSec && currentSec < scene.endSec
    )
    if (idx !== -1) return idx
    return scenes.length > 0 ? scenes.length - 1 : 0
  }, [currentSec, material.storyboard])

  const activeScene = material.storyboard?.[activeSceneIndex]

  const handleJumpToScene = (startSec) => {
    if (material.source === "jichuang" && material.hasLocalVideo) {
      setCurrentSec(startSec)
      setIsPlaying(true)
    } else if (material.source === "jichuang" && !material.hasLocalVideo) {
      onShowToast("当前素材暂未落盘原片，可点击左侧「补录本地原片」体验站内联播", "info")
    } else {
      onShowToast("达多多素材请点击左侧打开抖音原视频对照该分镜秒数回看", "info")
    }
  }

  const handleMockUpload = () => {
    setUploading(true)
    setTimeout(() => {
      setUploading(false)
      onUploadVideoSuccess(material.id)
      setCurrentSec(0)
      setIsPlaying(true)
    }, 600)
  }

  const handleCopyKeyword = (text) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {})
    }
    onShowToast(`已复制复查搜词：${text}`, "success")
  }

  const handleSubmitFeedback = () => {
    if (draftStatus === "abandoned" && !draftReason) {
      setReasonError(true)
      return
    }
    setReasonError(false)
    onSaveFeedback(material, {
      status: draftStatus,
      note: draftStatus === "selected" ? draftNote.trim() : "",
      abandonReason: draftStatus === "abandoned" ? draftReason : "",
      isCrossCategory: isCrossCategoryTab,
    })
  }

  const cycleSpeed = () => {
    const speeds = [1, 1.5, 2]
    const nextIdx = (speeds.indexOf(playbackRate) + 1) % speeds.length
    setPlaybackRate(speeds[nextIdx])
  }

  const progressPct =
    material.durationSec > 0 ? Math.min(100, (currentSec / material.durationSec) * 100) : 0

  return (
    <div className="flex-1 overflow-y-auto grid grid-cols-1 md:grid-cols-[316px_1fr] divide-y md:divide-y-0 md:divide-x divide-[var(--border-light)]">
      {/* ================= 左半区：原片播放 / 回看区 ================= */}
      <div className="p-5 flex flex-col gap-3.5 bg-[var(--gray-25)]">
        {material.source === "jichuang" && material.hasLocalVideo ? (
          <>
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold text-[var(--text-title)]">站内原片播放器</span>
              <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-[var(--success-bg)] text-[var(--success)]">
                原片已落盘
              </span>
            </div>

            <div
              className="relative w-full aspect-[9/16] rounded-xl overflow-hidden shadow-md border border-white/15 flex flex-col justify-between select-none"
              style={{ background: material.coverTheme?.gradient }}
            >
              <div className="p-3 flex items-center justify-between bg-gradient-to-b from-black/55 to-transparent">
                <span className="px-2 py-0.5 rounded-md text-xs font-medium text-white bg-black/45 backdrop-blur-sm">
                  {material.sourceLabel} · 完整原片
                </span>
                <span className="px-2 py-0.5 rounded-md text-xs font-mono text-white/90 bg-black/45">
                  {playbackRate.toFixed(1)}x
                </span>
              </div>

              <div
                onClick={() => {
                  if (currentSec >= material.durationSec) setCurrentSec(0)
                  setIsPlaying((p) => !p)
                }}
                className="flex-1 flex flex-col items-center justify-center px-4 text-center cursor-pointer"
              >
                <div
                  className={cn(
                    "w-14 h-14 rounded-full flex items-center justify-center transition-all shadow-lg mb-4",
                    isPlaying
                      ? "bg-black/35 text-white/90 scale-90 hover:scale-100"
                      : "bg-white/95 text-[var(--text-title)] scale-100 hover:scale-105"
                  )}
                >
                  {isPlaying ? (
                    <Pause size={22} className="fill-current" />
                  ) : (
                    <Play size={22} className="ml-0.5 fill-current" />
                  )}
                </div>

                {activeScene && (
                  <div className="w-full rounded-lg bg-black/50 backdrop-blur-md border border-white/15 p-3 text-left">
                    <div className="flex items-center justify-between gap-2 text-xs text-amber-200 font-medium">
                      <span>镜头 #{activeSceneIndex + 1}</span>
                      <span className="font-mono">{activeScene.timeLabel}</span>
                    </div>
                    <div className="mt-1 text-sm font-semibold text-white">
                      {activeScene.sceneTitle}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-white/85 line-clamp-3">
                      “{activeScene.script}”
                    </p>
                  </div>
                )}
              </div>

              <div className="p-3 bg-gradient-to-t from-black/80 via-black/55 to-transparent space-y-2">
                <input
                  type="range"
                  min={0}
                  max={material.durationSec}
                  step={0.1}
                  value={currentSec}
                  onChange={(e) => setCurrentSec(Number(e.target.value))}
                  aria-label="播放进度"
                  className="w-full h-1.5 accent-[var(--brand-primary)] cursor-pointer"
                />
                <div className="flex items-center justify-between text-white text-xs">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (currentSec >= material.durationSec) setCurrentSec(0)
                        setIsPlaying((p) => !p)
                      }}
                      className="p-1 rounded hover:bg-white/15 cursor-pointer"
                    >
                      {isPlaying ? <Pause size={14} /> : <Play size={14} />}
                    </button>
                    <span className="font-mono">
                      {formatTime(currentSec)} / {formatTime(material.durationSec)}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={cycleSpeed}
                      className="px-1.5 py-0.5 rounded bg-white/15 hover:bg-white/25 font-mono text-xs cursor-pointer"
                      title="切换播放倍速"
                    >
                      {playbackRate.toFixed(1)}x
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsMuted((m) => !m)}
                      className="p-1 rounded hover:bg-white/15 cursor-pointer"
                      title={isMuted ? "取消静音" : "静音"}
                    >
                      {isMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              提示：点击右侧任意分镜时间点，可自动跳转到对应秒数联播。当前进度{" "}
              <span className="font-mono font-medium text-[var(--text-title)]">
                {Math.round(progressPct)}%
              </span>
            </p>
          </>
        ) : material.source === "jichuang" && !material.hasLocalVideo ? (
          <>
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold text-[var(--text-title)]">原片兜底复查区</span>
              <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-[var(--warning-bg)] text-amber-700">
                偶发缺原片
              </span>
            </div>

            <div className="rounded-xl border border-amber-200 bg-[var(--bg-card)] p-4 space-y-3.5">
              <div className="flex items-start gap-2.5">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 bg-[var(--warning-bg)] text-amber-700">
                  <AlertTriangle size={16} />
                </div>
                <div>
                  <div className="text-sm font-semibold text-[var(--text-title)]">
                    站内 5 秒快速复查指引
                  </div>
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                    本次抓取未落盘原片，可按以下指纹在巨量即创站内 5 秒定位，或直接补传本地原片。
                  </p>
                </div>
              </div>

              <div className="rounded-lg bg-[var(--gray-50)] p-3 space-y-2 text-xs text-[var(--text-body)]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[var(--text-secondary)]">建议搜词：</span>
                  <Button
                    type="button"
                    variant="link"
                    size="xs"
                    onClick={() =>
                      handleCopyKeyword(material.missingVideoGuide?.searchKeyword || material.title)
                    }
                    className="h-auto p-0"
                  >
                    <Copy size={12} />
                    复制搜词
                  </Button>
                </div>
                <div className="text-sm font-medium text-[var(--text-title)]">
                  {material.missingVideoGuide?.searchKeyword}
                </div>
                <div>
                  <span className="text-[var(--text-secondary)]">标题片段：</span>
                  {material.missingVideoGuide?.titleSnippet}
                </div>
                <div>
                  <span className="text-[var(--text-secondary)]">核对时长：</span>
                  {material.missingVideoGuide?.durationHint}
                </div>
                <div>
                  <span className="text-[var(--text-secondary)]">首镜特征：</span>
                  {material.missingVideoGuide?.firstFrameFeature}
                </div>
              </div>

              <Button
                type="button"
                disabled={uploading}
                onClick={handleMockUpload}
                className="w-full"
              >
                <Upload size={15} />
                {uploading ? "正在落盘并生成时间轴索引..." : "上传 / 补录本地原片（模拟补传）"}
              </Button>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold text-[var(--text-title)]">抖音原链回看</span>
              <span
                className={cn(
                  "px-2 py-0.5 rounded-full text-xs font-medium",
                  material.linkInvalid
                    ? "bg-[var(--danger-bg)] text-[var(--danger)]"
                    : "bg-[var(--info-bg)] text-[var(--info)]"
                )}
              >
                {material.linkInvalid ? "链接已标失效" : "达多多原链"}
              </span>
            </div>

            <div
              className="relative w-full aspect-[9/14] rounded-xl overflow-hidden border border-[var(--border-base)] flex flex-col justify-between p-4"
              style={{ background: material.coverTheme?.gradient }}
            >
              <div className="flex items-center justify-between">
                <span className="px-2 py-0.5 rounded-md text-xs font-medium text-white bg-black/45">
                  达人：{material.authorName}
                </span>
                <span className="px-2 py-0.5 rounded-md text-xs font-mono text-white bg-black/50">
                  {material.durationText}
                </span>
              </div>

              <div className="rounded-lg bg-black/50 backdrop-blur-md border border-white/15 p-3.5 text-white space-y-3">
                <div className="text-sm font-medium leading-snug line-clamp-2">
                  {material.title}
                </div>
                <a
                  href={material.douyinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full h-9 rounded-lg text-sm font-medium inline-flex items-center justify-center gap-1.5 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white transition-colors"
                >
                  <ExternalLink size={15} />
                  一键打开抖音原视频
                </a>
              </div>
            </div>

            {/* 12/24 实测防呆提示 */}
            <div className="rounded-lg border border-sky-200 bg-[var(--info-bg)] p-3 text-xs leading-relaxed text-sky-800 flex items-start gap-2">
              <Info size={15} className="shrink-0 mt-0.5" />
              <span>
                <strong>回看提示：</strong>未登录抖音时，打开链接后点右上角 <strong>×</strong>{" "}
                关掉登录浮层即可直接播放原视频。
              </span>
            </div>

            {/* 标记失效 / 补链交互 */}
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onUpdateDouyinLink(material.id, { toggleInvalid: true })}
                className={cn(
                  "flex-1 shadow-none",
                  material.linkInvalid && "text-[var(--success)]"
                )}
              >
                <Link2Off size={13} />
                {material.linkInvalid ? "恢复链接有效" : "标记失效"}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowFixLink((v) => !v)}
                className="flex-1 shadow-none"
              >
                <Link2 size={13} />
                补录新链
              </Button>
            </div>

            {showFixLink && (
              <div className="rounded-lg border border-[var(--border-base)] bg-[var(--bg-card)] p-3 space-y-2.5">
                <input
                  type="url"
                  value={customLink}
                  onChange={(e) => setCustomLink(e.target.value)}
                  placeholder="粘贴新的抖音视频链接..."
                  className="w-full h-9 px-3 rounded-lg border border-[var(--border-base)] bg-white text-sm text-[var(--text-title)] outline-none focus:border-[var(--brand-primary)]"
                />
                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowFixLink(false)}
                  >
                    取消
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      if (!customLink.trim()) return
                      onUpdateDouyinLink(material.id, { newUrl: customLink.trim() })
                      setShowFixLink(false)
                    }}
                  >
                    保存新链
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* ================= 右半区：依据、分镜与采用反馈区 ================= */}
      <div className="p-5 space-y-5 overflow-y-auto">
        {/* 标题与基础元数据 */}
        <div>
          <div className="flex flex-wrap items-center gap-1.5 mb-2.5">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]">
              {material.matchLabel}
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-[var(--gray-100)] text-[var(--text-body)]">
              {material.gradeLabel}
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-[var(--gray-100)] text-[var(--text-secondary)]">
              {material.teamName} · {material.category}
            </span>
            {material.riskTag && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-[var(--warning-bg)] text-amber-700">
                <AlertTriangle size={12} />
                {material.riskTag}
              </span>
            )}
          </div>

          <h3 className="text-base font-semibold leading-snug text-[var(--text-title)]">
            {material.title}
          </h3>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--text-secondary)]">
            <span>
              目标商品：<strong className="text-[var(--text-body)]">{material.targetProduct}</strong>
            </span>
            <span>发布/投放：{material.publishedAt}</span>
          </div>
        </div>

        {/* 完整指标快照 */}
        <div className="rounded-xl border border-[var(--border-base)] bg-[var(--gray-25)] p-4">
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="text-sm font-semibold text-[var(--text-title)]">完整指标快照</span>
            <span className="text-xs text-[var(--text-secondary)]">{material.statPeriod}</span>
          </div>

          {material.source === "daduoduo" ? (
            <div className="grid grid-cols-5 gap-2">
              {[
                { label: "达人粉丝", val: material.metrics.followers },
                { label: "视频点赞", val: material.metrics.likes },
                { label: "评论数", val: material.metrics.comments },
                { label: "转发数", val: material.metrics.shares },
                { label: "转赞比", val: material.metrics.shareLikeRate },
              ].map((m) => (
                <div
                  key={m.label}
                  className="rounded-lg bg-white border border-[var(--border-light)] p-2.5 text-center"
                >
                  <div className="text-xs text-[var(--text-secondary)]">{m.label}</div>
                  <div
                    className="mt-1 text-sm font-semibold text-[var(--text-title)] truncate"
                    title={m.val}
                  >
                    {m.val}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-5 gap-2">
                {[
                  { label: "消耗档", val: material.metrics.spendTier.replace("（平台估算）", "") },
                  { label: "3s 完播", val: material.metrics.play3sRate },
                  { label: "CVR", val: material.metrics.cvr },
                  { label: "CTR", val: material.metrics.ctr },
                  { label: "全片完播", val: material.metrics.completeRate },
                ].map((m) => (
                  <div
                    key={m.label}
                    className="rounded-lg bg-white border border-[var(--border-light)] p-2.5 text-center"
                  >
                    <div className="text-xs text-[var(--text-secondary)]">{m.label}</div>
                    <div className="mt-1 text-sm font-semibold text-[var(--text-title)]">
                      {m.val}
                    </div>
                  </div>
                ))}
              </div>
              <p className="mt-2.5 text-xs text-[var(--text-secondary)]">
                * 估算口径提示：即创消耗档位为平台公开估算区间，不反推真实投放消耗金额。
              </p>
            </>
          )}
        </div>

        {/* 动态推荐理由 */}
        <div className="rounded-xl border border-[var(--brand-primary-border)] bg-[var(--brand-primary-soft)] p-4">
          <div className="flex items-center gap-1.5 text-sm font-semibold text-[var(--brand-primary)]">
            <Sparkles size={15} />
            <span>动态推荐理由（按当前任务规则实时生成）</span>
          </div>
          <p className="mt-1.5 text-sm font-medium text-[var(--text-title)]">
            {material.recommendReason}
          </p>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {(material.hitRules || []).map((rule) => (
              <span
                key={rule}
                className="px-2.5 py-0.5 rounded-md bg-white/90 border border-[var(--brand-primary-border)] text-xs text-[var(--text-body)]"
              >
                {rule}
              </span>
            ))}
          </div>
        </div>

        {/* 清洗后分镜 / 口播时间轴 */}
        <div>
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-sm font-semibold text-[var(--text-title)] flex items-center gap-1.5">
              <Clock size={15} className="text-[var(--text-secondary)]" />
              清洗后分镜 / 口播时间轴
            </span>
            <span className="text-xs text-[var(--text-secondary)]">
              {material.source === "jichuang" && material.hasLocalVideo
                ? "点击任意片段跳秒播放"
                : "已自动剔除跨镜重复口播"}
            </span>
          </div>
          <div className="space-y-2">
            {(material.storyboard || []).map((scene, idx) => {
              const isCurrent =
                material.source === "jichuang" &&
                material.hasLocalVideo &&
                activeSceneIndex === idx
              return (
                <button
                  key={scene.timeLabel}
                  type="button"
                  onClick={() => handleJumpToScene(scene.startSec)}
                  className={cn(
                    "w-full text-left rounded-lg border p-3 transition-colors cursor-pointer",
                    isCurrent
                      ? "bg-[var(--brand-primary-soft)] border-[var(--brand-primary)]"
                      : "bg-[var(--bg-card)] border-[var(--border-base)] hover:border-[var(--gray-300)] hover:bg-[var(--gray-25)]"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-[var(--text-title)]">
                      {scene.sceneTitle}
                    </span>
                    <span
                      className={cn(
                        "px-2 py-0.5 rounded-md font-mono text-xs font-medium",
                        isCurrent
                          ? "bg-[var(--brand-primary)] text-white"
                          : "bg-[var(--gray-100)] text-[var(--text-secondary)]"
                      )}
                    >
                      {scene.timeLabel}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--text-body)]">
                    {scene.script}
                  </p>
                </button>
              )
            })}
          </div>
        </div>

        {/* 去重状态标签 */}
        <div className="rounded-lg border border-[var(--border-light)] bg-[var(--gray-50)] px-3.5 py-2.5 flex items-center gap-2 text-xs">
          <ShieldCheck size={16} className="text-[var(--success)] shrink-0" />
          <span className="text-[var(--text-secondary)]">去重状态：</span>
          <span className="font-medium text-[var(--text-title)]">{material.dedupStatus}</span>
        </div>

        {/* 采用 / 放弃反馈登记区 */}
        <div className="rounded-xl border border-[var(--border-base)] bg-[var(--bg-card)] p-4 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-[var(--text-title)]">
              {isUnassignedRole ? "个人选片收藏" : "选片反馈登记"}
            </span>
            {isUnassignedRole ? (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-[var(--info-bg)] text-[var(--info)]">
                无归属同事 · 仅存个人选片，不计入业务团队统计
              </span>
            ) : isCrossCategoryTab ? (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-[var(--info-bg)] text-[var(--info)]">
                外部跨品类公共池 · 独立记账（隐藏放弃操作）
              </span>
            ) : null}
          </div>

          <div className="flex items-center gap-2">
            {!isUnassignedRole && (
              <Button
                type="button"
                variant={draftStatus === "selected" ? "default" : "outline"}
                onClick={() => {
                  setDraftStatus("selected")
                  setReasonError(false)
                }}
                className="flex-1 shadow-none"
              >
                <Check size={15} />
                {isCrossCategoryTab ? "跨品类借鉴（加入选片）" : "选用"}
              </Button>
            )}

            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setDraftStatus("favorited")
                setReasonError(false)
              }}
              className={cn(
                "flex-1 shadow-none",
                draftStatus === "favorited" &&
                  "border-amber-400 bg-[var(--warning-bg)] text-amber-700 hover:bg-amber-100/80"
              )}
            >
              <Star size={15} className={draftStatus === "favorited" ? "fill-current" : ""} />
              {isUnassignedRole ? "收藏至我的选片" : "先收藏"}
            </Button>

            {!isCrossCategoryTab && !isUnassignedRole && (
              <Button
                type="button"
                variant="outline"
                onClick={() => setDraftStatus("abandoned")}
                className={cn(
                  "flex-1 shadow-none",
                  draftStatus === "abandoned" &&
                    "border-[var(--gray-800)] bg-[var(--gray-800)] text-white hover:bg-[var(--gray-700)] hover:text-white"
                )}
              >
                <X size={15} />
                放弃
              </Button>
            )}
          </div>

          {draftStatus === "selected" && (
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--text-secondary)]">
                借鉴点 / 翻拍备注（选填，仅本团队可见）
              </label>
              <textarea
                rows={2}
                value={draftNote}
                onChange={(e) => setDraftNote(e.target.value)}
                placeholder="例如：借鉴前 3 秒双量筒对比实验构图，本周脚本组安排翻拍..."
                className="w-full rounded-lg border border-[var(--border-base)] bg-[var(--gray-25)] p-3 text-sm text-[var(--text-title)] resize-none outline-none focus:border-[var(--brand-primary)]"
              />
            </div>
          )}

          {draftStatus === "abandoned" && !isCrossCategoryTab && (
            <div className="space-y-2">
              <label className="text-xs font-medium text-[var(--text-secondary)]">
                放弃原因（必选，用于效果复盘反哺规则优化）
              </label>
              <div className="flex flex-wrap gap-1.5">
                {ABANDON_REASONS.map((reason) => {
                  const picked = draftReason === reason
                  return (
                    <Button
                      key={reason}
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setDraftReason(reason)
                        setReasonError(false)
                      }}
                      className={cn(
                        "shadow-none",
                        picked &&
                          "border-[var(--danger)] bg-[var(--danger-bg)] text-[var(--danger)] hover:bg-[var(--danger-bg)]"
                      )}
                    >
                      {reason}
                    </Button>
                  )
                })}
              </div>
              {reasonError && (
                <p className="text-xs font-medium text-[var(--danger)]">
                  请先选择 1 项放弃原因后再提交。
                </p>
              )}
            </div>
          )}

          <div className="flex items-center justify-between pt-1">
            <span className="text-xs text-[var(--text-secondary)]">
              {actionState?.updatedAt
                ? `上次登记：${actionState.operatorName ? `${actionState.operatorName} · ` : ""}${actionState.updatedAt}`
                : "提交后实时同步至本团队选片池与统计条"}
            </span>
            <Button type="button" onClick={handleSubmitFeedback}>
              <CheckCircle2 size={15} />
              提交反馈
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function MaterialDetailDrawer({
  isOpen,
  materials,
  currentIndex,
  actionMap,
  isCrossCategoryTab,
  isUnassignedRole = false,
  onClose,
  onNavigateIndex,
  onSaveFeedback,
  onUploadVideoSuccess,
  onUpdateDouyinLink,
  onShowToast,
}) {
  const material = currentIndex >= 0 && currentIndex < materials.length ? materials[currentIndex] : null
  const hasPrev = currentIndex > 0
  const hasNext = currentIndex >= 0 && currentIndex < materials.length - 1

  // 键盘快捷键：ArrowUp / ArrowDown 切条，Escape 关闭
  useEffect(() => {
    if (!isOpen) return undefined
    const handleKeyDown = (e) => {
      const tag = e.target?.tagName?.toLowerCase()
      const isEditing = tag === "input" || tag === "textarea" || tag === "select"
      if (e.key === "Escape") {
        e.preventDefault()
        onClose()
        return
      }
      if (isEditing) return
      if (e.key === "ArrowUp" && hasPrev) {
        e.preventDefault()
        onNavigateIndex(currentIndex - 1)
      } else if (e.key === "ArrowDown" && hasNext) {
        e.preventDefault()
        onNavigateIndex(currentIndex + 1)
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [isOpen, hasPrev, hasNext, currentIndex, onNavigateIndex, onClose])

  if (!isOpen || !material) return null

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="absolute inset-0 bg-black/30 backdrop-blur-[1px]"
        onClick={onClose}
      />

      <div className="relative z-10 w-full max-w-[840px] h-full flex flex-col bg-[var(--bg-card)] shadow-2xl border-l border-[var(--border-base)]">
        {/* 抽屉头部：序号 + ↑上一条 / ↓下一条 + 关闭 */}
        <header className="h-14 px-5 border-b border-[var(--border-base)] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <span className="px-2.5 py-1 rounded-md text-xs font-semibold bg-[var(--gray-100)] text-[var(--text-title)]">
              第 {currentIndex + 1} / {materials.length} 条
            </span>

            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!hasPrev}
                onClick={() => hasPrev && onNavigateIndex(currentIndex - 1)}
                className="shadow-none"
              >
                <ChevronUp size={14} />
                上一条
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!hasNext}
                onClick={() => hasNext && onNavigateIndex(currentIndex + 1)}
                className="shadow-none"
              >
                <ChevronDown size={14} />
                下一条
              </Button>
            </div>

            <span className="hidden sm:inline text-xs text-[var(--text-disabled)]">
              支持键盘 ↑ / ↓ 连续刷片 · Esc 关闭
            </span>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={onClose}
            aria-label="关闭抽屉"
            className="text-[var(--text-secondary)]"
          >
            <X size={18} />
          </Button>
        </header>

        <DrawerContent
          key={`${material.id}-${isCrossCategoryTab ? "cross" : "normal"}-${isUnassignedRole ? "unassigned" : "team"}`}
          material={material}
          actionState={actionMap[material.id]}
          isCrossCategoryTab={isCrossCategoryTab}
          isUnassignedRole={isUnassignedRole}
          onSaveFeedback={onSaveFeedback}
          onUploadVideoSuccess={onUploadVideoSuccess}
          onUpdateDouyinLink={onUpdateDouyinLink}
          onShowToast={onShowToast}
        />
      </div>
    </div>
  )
}
