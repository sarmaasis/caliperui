"use client";

import { PanelLeft } from "lucide-react";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "./lib/cn";
import "./sidebar.css";

export type SidebarItem = { id: string; label: string; icon: ReactNode };

export function Sidebar({
  label = "Project",
  items,
  value,
  defaultValue,
  onValueChange,
  collapsed,
  defaultCollapsed = false,
  onCollapsedChange,
  className,
}: {
  label?: string;
  items: readonly SidebarItem[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  collapsed?: boolean;
  defaultCollapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  className?: string;
}) {
  const [localValue, setLocalValue] = useState(defaultValue ?? items[0]?.id ?? "");
  const [localCollapsed, setLocalCollapsed] = useState(defaultCollapsed);
  const current = value ?? localValue;
  const closed = collapsed ?? localCollapsed;
  // One selection pill that travels to the chosen item instead of the tint jumping between rows.
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const [pill, setPill] = useState<{ top: number; height: number } | null>(null);
  useLayoutEffect(() => {
    const button = buttons.current.get(current);
    setPill(button ? { top: button.offsetTop, height: button.offsetHeight } : null);
  }, [current, items]);

  function select(next: string) {
    if (value == null) setLocalValue(next);
    onValueChange?.(next);
  }

  function toggle() {
    const next = !closed;
    if (collapsed == null) setLocalCollapsed(next);
    onCollapsedChange?.(next);
  }

  return (
    <aside data-slot="sidebar" data-collapsed={closed || undefined} aria-label={label} className={cn("flex h-72 flex-col overflow-hidden border-r border-border bg-background", className)}>
      <div className="flex h-12 items-center gap-2 px-2">
        <button type="button" aria-pressed={closed} aria-label={closed ? "Expand sidebar" : "Collapse sidebar"} className="grid size-9 shrink-0 place-items-center rounded-[10px] text-muted-foreground outline-none hover:bg-muted hover:text-foreground active:bg-[var(--raised-press)] focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-ring" onClick={toggle}>
          <PanelLeft aria-hidden="true" className="size-4" />
        </button>
        <span data-slot="sidebar-label"><span className="truncate text-sm font-semibold">{label}</span></span>
      </div>
      <nav className="relative isolate grid gap-1 px-2">
        {pill && <span data-slot="sidebar-pill" aria-hidden="true" style={{ transform: `translateY(${pill.top}px)`, height: pill.height }} />}
        {items.map((item) => (
          <button
            key={item.id}
            ref={(node) => {
              if (node) buttons.current.set(item.id, node);
              else buttons.current.delete(item.id);
            }}
            type="button"
            data-slot="sidebar-item"
            aria-current={item.id === current ? "page" : undefined}
            title={item.label}
            className="flex h-9 items-center gap-2.5 rounded-[10px] px-2 text-sm text-muted-foreground outline-none aria-[current=page]:font-medium aria-[current=page]:text-foreground focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-ring"
            onClick={() => select(item.id)}
          >
            {/* Icons are drawn at 16px, the toggle's size, so every row lines up on one centre whatever icon set is passed. */}
            <span className="grid size-5 shrink-0 place-items-center [&_svg]:size-4">{item.icon}</span>
            <span data-slot="sidebar-label"><span className="truncate">{item.label}</span></span>
          </button>
        ))}
      </nav>
    </aside>
  );
}
