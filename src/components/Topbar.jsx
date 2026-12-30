"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useState } from "react"
import { Bell, BookOpen, CheckCircle2, Coins, KeyRound, LogOut, Menu, Palette, RefreshCw, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { useSidebar } from "./LayoutClient"
import { topNavItems } from "@/config/navigation"
import SafeImage from "./SafeImage"
import { taskReminderPreview } from "@/data/demo/task-reminders"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { getCurrentUser, POINTS_CHANGE_EVENT, readPointsState } from "@/lib/points-store"

function getUsageStats(state) {
  const now = new Date()
  const today = now.toDateString()
  const year = now.getFullYear()
  const consumed = state.ledger.filter((item) => item.amount < 0)

  return {
    today: consumed
      .filter((item) => new Date(item.createdAt).toDateString() === today)
      .reduce((total, item) => total + Math.abs(item.amount), 0),
    year: consumed
      .filter((item) => new Date(item.createdAt).getFullYear() === year)
      .reduce((total, item) => total + Math.abs(item.amount), 0),
  }
}

export default function Topbar() {
  const { open, setOpen } = useSidebar()
  const pathname = usePathname()
  const user = getCurrentUser()
  const [pointsState, setPointsState] = useState(() => readPointsState())
  const usage = getUsageStats(pointsState)
  const [reminderEnabled, setReminderEnabled] = useState(false)
  const [reminderPreview, setReminderPreview] = useState(false)

  function changeReminder() {
    const next = !reminderEnabled
    setReminderEnabled(next)
    setReminderPreview(next)
  }

  useEffect(() => {
    const sync = (event) => setPointsState(event.detail || readPointsState())
    window.addEventListener(POINTS_CHANGE_EVENT, sync)
    return () => window.removeEventListener(POINTS_CHANGE_EVENT, sync)
  }, [])

  return (
    <header className="fixed top-0 left-0 right-0 z-50 h-14 bg-white border-b flex items-center justify-between px-3 md:px-4 lg:px-5"
      style={{ borderColor: "var(--border-base)" }}>

      {/* Left: Hamburger + Logo */}
      <div className="flex items-center gap-2 md:gap-3 shrink-0 mr-2">
        <button
          className="lg:hidden p-1.5 rounded-lg hover:bg-[var(--bg-hover)] transition-colors"
          onClick={() => setOpen(!open)}
          aria-label="Toggle menu"
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
        <Link href="/home" className="flex items-center gap-2 md:gap-2.5">
          <SafeImage src="/logo.png" alt="先马" className="w-7 h-7 object-contain md:w-8 md:h-8 rounded-full" />
          <div className="hidden sm:block leading-tight">
            <div className="whitespace-nowrap text-[13px] font-semibold md:text-[15px]" style={{ color: "var(--text-title)" }}>先马AI内容与视觉平台</div>
            <div className="hidden text-[10px] text-[var(--text-secondary)] xl:block xl:text-[11px]">企业智能设计工作台</div>
          </div>
        </Link>
      </div>

      {/* Center: Primary navigation */}
      <nav
        className="hidden lg:flex h-[38px] items-center gap-1 rounded-full px-1"
        style={{ background: "var(--gray-100)" }}
        aria-label="一级菜单"
      >
        {topNavItems.map((item) => {
          const active = item.match(pathname)
          return (
            <Link
              key={item.key}
              href={item.href}
              className={cn(
                "relative flex h-[34px] items-center whitespace-nowrap rounded-full px-3 text-sm font-semibold transition-colors xl:px-4",
                active
                  ? "text-[var(--brand-primary)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-title)]"
              )}
            >
              {item.label}
              {active && (
                <span
                  className="absolute left-3 right-3 bottom-[-2px] h-0.5 rounded-full"
                  style={{ background: "var(--brand-primary)" }}
                />
              )}
            </Link>
          )
        })}
      </nav>

      {/* Right: UI 样式 + Credits + User */}
      <div className="ml-2 flex shrink-0 items-center gap-2 xl:gap-3">
        <Link href="/ui-guide"
          title="UI 样式"
          aria-label="UI 样式"
          className="inline-flex size-8 items-center justify-center gap-1.5 rounded-full border text-xs font-medium transition-colors hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] xl:w-auto xl:px-2.5"
          style={{ color: "var(--text-secondary)", borderColor: "var(--border-base)" }}>
          <Palette size={14} />
          <span className="hidden xl:inline">UI 样式</span>
        </Link>
        <Link href="/points" aria-label={`积分中心，当前 ${pointsState.balance} 积分`} className="inline-flex items-center gap-1.5 h-7 md:h-8 px-2 md:px-3 rounded-full text-[11px] md:text-[13px] font-medium transition-colors hover:ring-2 hover:ring-[var(--brand-primary-soft)]"
          style={{
            backgroundColor: "var(--brand-primary-soft)",
            color: "var(--brand-primary)",
            fontVariantNumeric: "tabular-nums",
          }}>
          <Coins size={14} />
          <span className="hidden sm:inline">{pointsState.balance.toLocaleString()} 积分</span>
          <span className="sm:hidden font-semibold">{pointsState.balance.toLocaleString()}</span>
        </Link>
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label="打开个人信息"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-medium text-white outline-none transition-shadow hover:ring-2 hover:ring-[var(--brand-primary-soft)] focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] md:h-8 md:w-8 md:text-[13px]"
            style={{ background: "var(--brand-primary)" }}
          >
            {user.name.slice(0, 1)}
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            sideOffset={10}
            className="w-[260px] overflow-hidden border bg-[var(--bg-card)] p-0 text-[var(--text-body)] shadow-lg ring-0"
            style={{ borderColor: "var(--border-base)" }}
          >
            <div className="p-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[var(--text-title)]">{user.name}</p>
                  <p className="mt-0.5 truncate text-xs text-[var(--text-secondary)]">{user.department} · {user.role}</p>
                </div>
                <span className="shrink-0 rounded-md bg-[var(--success-bg)] px-1.5 py-0.5 text-[11px] text-[var(--success)]">演示账号</span>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <ProfileStat label="可用积分" value={pointsState.balance} />
                <ProfileStat label="今日使用" value={usage.today} />
                <ProfileStat label="本年使用" value={usage.year} />
                <ProfileStat label="待同步事件" value={user.pendingSyncEvents} />
              </div>
            </div>
            <DropdownMenuSeparator className="m-0" />
            <div className="p-1.5">
              <DropdownMenuItem render={<Link href="/points" />} className="h-9 gap-2 px-2.5">
                <Coins />积分中心
              </DropdownMenuItem>
              <DropdownMenuItem render={<Link href="/help-docs" />} className="h-9 gap-2 px-2.5">
                <BookOpen />帮助文档
              </DropdownMenuItem>
              <DropdownMenuItem className="h-9 gap-2 px-2.5">
                <KeyRound />修改密码
              </DropdownMenuItem>
              <DropdownMenuItem className="h-9 gap-2 px-2.5">
                <RefreshCw />刷新账号信息
              </DropdownMenuItem>
              <DropdownMenuItem onClick={changeReminder} className="min-h-9 gap-2 px-2.5">
                <Bell />任务完成提醒<span className="ml-auto flex items-center gap-2 text-[11px] text-[var(--text-secondary)]">{reminderEnabled ? "已开启" : "未开启"}<span aria-hidden="true" className={cn("flex h-4 w-7 items-center rounded-full p-0.5", reminderEnabled ? "justify-end bg-[var(--brand-primary)]" : "justify-start bg-[var(--gray-300)]")}><span className="size-3 rounded-full bg-[var(--white)]" /></span></span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="h-9 gap-2 px-2.5">
                <LogOut />退出登录
              </DropdownMenuItem>
            </div>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      {reminderPreview && <aside role="status" aria-label="模拟任务完成提醒" className="fixed bottom-5 right-5 z-[1300] w-[360px] max-w-[calc(100vw-32px)] rounded-xl border border-[var(--border-base)] bg-[var(--bg-card)] p-4 text-[var(--text-body)] shadow-xl">
        <div className="flex items-center justify-between gap-3"><span className="flex items-center gap-2 text-xs text-[var(--text-secondary)]"><SafeImage src="/logo.png" alt="" className="size-5 rounded" />先马AI内容与视觉平台<span className="rounded bg-[var(--gray-100)] px-1.5 py-0.5 text-[10px]">模拟提醒</span></span><button type="button" aria-label="关闭任务完成提醒" onClick={() => setReminderPreview(false)} className="grid size-6 shrink-0 place-items-center rounded hover:bg-[var(--bg-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"><X size={14} /></button></div>
        <div className="mt-3 flex items-start gap-2"><CheckCircle2 size={19} className="mt-0.5 shrink-0 text-[var(--success)]" /><div><p className="text-sm font-semibold text-[var(--text-title)]">{taskReminderPreview.title}</p><p className="mt-1 text-xs leading-5 text-[var(--text-secondary)]">{taskReminderPreview.description}</p></div></div>
        <p className="mt-3 border-t border-[var(--border-light)] pt-3 text-xs text-[var(--text-secondary)]">任务完成后可返回对应任务查看结果。</p>
      </aside>}

    </header>
  )
}

function ProfileStat({ label, value }) {
  return (
    <div className="rounded-md border bg-[var(--gray-50)] px-2.5 py-2" style={{ borderColor: "var(--border-base)" }}>
      <p className="text-[11px] text-[var(--text-secondary)]">{label}</p>
      <p className="mt-1 text-sm font-semibold tabular-nums text-[var(--text-title)]">{value.toLocaleString()}</p>
    </div>
  )
}
