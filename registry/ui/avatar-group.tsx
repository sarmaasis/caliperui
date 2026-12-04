import type { CSSProperties } from "react";
import { Avatar } from "./avatar";
import { cn } from "./lib/cn";
import "./avatar-group.css";

export type AvatarGroupMember = {
  name: string;
  src?: string;
  status?: "online" | "offline";
};

export function AvatarGroup({
  members,
  max = 4,
  label = "Team members",
  className,
}: {
  members: readonly AvatarGroupMember[];
  max?: number;
  label?: string;
  className?: string;
}) {
  const count = Math.max(1, max);
  const hidden = members.slice(count);
  /* Everyone is rendered; those past `max` fold away behind the "+N" chip and slide in on hover, so the stack
     can show the whole team. The chip names them for assistive technology; the revealed avatars repeat it. */
  return (
    <div role="group" aria-label={label} data-slot="avatar-group" className={cn("inline-flex items-center", className)}>
      {members.map((member, index) => (
        <span
          key={member.name}
          data-slot="avatar-group-item"
          data-extra={index >= count || undefined}
          aria-hidden={index >= count || undefined}
          style={index >= count ? ({ "--i": index - count } as CSSProperties) : undefined}
          className="relative"
        >
          <Avatar name={member.name} src={member.src} className="ring-2 ring-background" />
          {member.status === "online" && (
            <span aria-hidden="true" data-slot="avatar-status" className="absolute right-0 bottom-0 size-2 rounded-full bg-success ring-2 ring-background" />
          )}
        </span>
      ))}
      {hidden.length > 0 && (
        <span role="img" aria-label={`${hidden.length} more: ${hidden.map((m) => m.name).join(", ")}`} data-slot="avatar-overflow" className="relative z-10 inline-flex size-8 items-center justify-center rounded-surface bg-muted text-xs font-medium ring-2 ring-background">
          +{hidden.length}
        </span>
      )}
    </div>
  );
}
