"use client"

import { useState } from "react"
import { ChevronDown } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

export default function ViralSelect({
  value,
  options,
  onChange,
  prefix,
  icon: Icon,
  ariaLabel,
  active = false,
  align = "start",
  size = "default",
  className,
  contentClassName,
}) {
  const [open, setOpen] = useState(false)
  const currentOption = options.find((opt) => opt.value === value) || options[0]

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="outline"
            size={size === "sm" ? "sm" : "default"}
            aria-label={ariaLabel}
            className={cn(
              "justify-between gap-2 font-medium shadow-none",
              size === "sm" ? "h-8 px-3 text-xs" : "h-9 px-3 text-sm",
              active
                ? "border-[var(--brand-primary)] bg-[var(--brand-primary-soft)] text-[var(--brand-primary)] hover:border-[var(--brand-primary)] hover:bg-[var(--camellia-alpha-14)]"
                : "border-[var(--border-base)] bg-[var(--bg-card)] text-[var(--text-title)] hover:border-[var(--gray-300)] hover:bg-[var(--gray-50)]",
              className
            )}
          />
        }
      >
        <span className="flex items-center gap-1.5 min-w-0 truncate">
          {Icon && (
            <Icon
              size={size === "sm" ? 14 : 15}
              className={cn(
                "shrink-0",
                active ? "text-[var(--brand-primary)]" : "text-[var(--text-secondary)]"
              )}
            />
          )}
          {prefix && (
            <span
              className={cn(
                "font-normal shrink-0",
                active ? "text-[var(--brand-primary)]/80" : "text-[var(--text-secondary)]"
              )}
            >
              {prefix}：
            </span>
          )}
          <span className="truncate">{currentOption?.label}</span>
        </span>
        <ChevronDown
          size={14}
          className={cn(
            "shrink-0 transition-transform duration-150 group-aria-expanded/button:rotate-180",
            active ? "text-[var(--brand-primary)]" : "text-[var(--text-secondary)]"
          )}
        />
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align={align}
        sideOffset={6}
        className={cn("min-w-[180px]", contentClassName)}
      >
        <DropdownMenuRadioGroup
          value={value}
          onValueChange={(nextVal) => {
            onChange(nextVal)
            setOpen(false)
          }}
        >
          {options.map((opt) => (
            <DropdownMenuRadioItem key={opt.value} value={opt.value}>
              <div className="flex flex-col min-w-0">
                <span className="truncate">{opt.label}</span>
                {opt.description && (
                  <span className="text-xs text-[var(--text-secondary)] truncate">
                    {opt.description}
                  </span>
                )}
              </div>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
