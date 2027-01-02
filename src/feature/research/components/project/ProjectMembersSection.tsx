/**
 * Project Members Section
 * 研究团队区块
 *
 * Sidebar rail card: one row per active member, former members folded into a
 * collapsible the owner can expand to pull someone back in.
 */

import { Crown, Loader2 } from "lucide-react";
import { cn } from "@/utils/classNames";
import { formatUserIdentity, getUserIdentityInitial } from "@/lib/identity";
import type {
  FormerProjectMember,
  PendingProjectLeadershipTransfer,
  ProjectMember,
} from "@/lib/research.service";
import type { PublicProjectMember } from "@/lib/profile.service";
import { ResearchSectionCard } from "../shared/ResearchSectionCard";
import {
  formatProjectDate,
  getRoleLabel,
  isProjectMember,
} from "../../pages/researchProjectViewModel";

export function ProjectMembersSection({
  members,
  formerMembers,
  hasProject,
  currentUserId,
  isReadOnlyMode,
  isOwner,
  isAdmin,
  canManageProject,
  pendingApplicationCount,
  restoreMemberError,
  isAddingFormerMemberId,
  pendingLeadershipTransfer,
  leadershipTransferError,
  leadershipTransferAction,
  onOpenApplications,
  onRequestRemoveMember,
  onRestoreFormerMember,
  onRequestLeadershipTransfer,
  onAcceptLeadershipTransfer,
  onDeclineLeadershipTransfer,
  onCancelLeadershipTransfer,
}: {
  members: Array<ProjectMember | PublicProjectMember>;
  formerMembers: FormerProjectMember[];
  hasProject: boolean;
  currentUserId?: string;
  isReadOnlyMode: boolean;
  isOwner: boolean;
  isAdmin: boolean;
  canManageProject: boolean;
  pendingApplicationCount: number;
  restoreMemberError: string | null;
  isAddingFormerMemberId: string | null;
  pendingLeadershipTransfer?: PendingProjectLeadershipTransfer | null;
  leadershipTransferError: string | null;
  leadershipTransferAction: string | null;
  onOpenApplications: () => void;
  onRequestRemoveMember: (member: ProjectMember) => void;
  onRestoreFormerMember: (member: FormerProjectMember) => void;
  onRequestLeadershipTransfer: (member: ProjectMember) => void;
  onAcceptLeadershipTransfer: () => void;
  onDeclineLeadershipTransfer: () => void;
  onCancelLeadershipTransfer: () => void;
}) {
  const isLeadershipTransferPending = leadershipTransferAction !== null;
  const visiblePendingLeadershipTransfer =
    pendingLeadershipTransfer
    && (isOwner || isAdmin || pendingLeadershipTransfer.nominee.user_id === currentUserId)
      ? pendingLeadershipTransfer
      : null;

  return (
    <ResearchSectionCard
      title="团队成员"
      actions={
        <>
          <span className="text-sm tabular-nums text-[var(--research-muted)]">
            {members.length} 人
          </span>
          {canManageProject && (
            <button
              onClick={onOpenApplications}
              className={cn(
                "inline-flex h-8 items-center gap-2 rounded-lg px-3 text-sm font-medium",
                pendingApplicationCount > 0
                  ? "research-button research-button-primary"
                  : "research-button"
              )}
            >
              申请管理
              {pendingApplicationCount > 0 && (
                <span className="tabular-nums opacity-80" style={{ fontFamily: "var(--font-mono)" }}>
                  {pendingApplicationCount}
                </span>
              )}
            </button>
          )}
        </>
      }
    >
      {visiblePendingLeadershipTransfer && (
        <div className="mb-4 rounded-lg border border-[var(--research-line)] bg-[var(--research-head)] p-3">
          <div className="flex items-start gap-2">
            <Crown className="mt-0.5 h-4 w-4 shrink-0 text-[var(--research-muted)]" strokeWidth={1.5} aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-[var(--paper-foreground)]">
                {formatUserIdentity(visiblePendingLeadershipTransfer.outgoing_owner)} 已邀请{" "}
                {formatUserIdentity(visiblePendingLeadershipTransfer.nominee)} 接任组长
              </p>
              <p className="mt-1 text-sm leading-5 text-[var(--research-muted)]">
                由 {formatUserIdentity(visiblePendingLeadershipTransfer.initiator)} 发起 · 有效期至{" "}
                {new Date(visiblePendingLeadershipTransfer.expires_at).toLocaleString("zh-CN", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </p>
            </div>
          </div>

          {(visiblePendingLeadershipTransfer.can_accept
            || visiblePendingLeadershipTransfer.can_decline
            || visiblePendingLeadershipTransfer.can_cancel) && (
            <div className="mt-3 flex flex-wrap gap-2">
              {visiblePendingLeadershipTransfer.can_accept && (
                <button
                  type="button"
                  onClick={onAcceptLeadershipTransfer}
                  disabled={isLeadershipTransferPending}
                  className="research-button research-button-primary inline-flex h-8 items-center gap-1 rounded-lg px-3 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {leadershipTransferAction === "accept" && <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />}
                  接受
                </button>
              )}
              {visiblePendingLeadershipTransfer.can_decline && (
                <button
                  type="button"
                  onClick={onDeclineLeadershipTransfer}
                  disabled={isLeadershipTransferPending}
                  className="research-button inline-flex h-8 items-center gap-1 rounded-lg px-3 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {leadershipTransferAction === "decline" && <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />}
                  拒绝
                </button>
              )}
              {visiblePendingLeadershipTransfer.can_cancel && (
                <button
                  type="button"
                  onClick={onCancelLeadershipTransfer}
                  disabled={isLeadershipTransferPending}
                  className="inline-flex h-8 items-center gap-1 rounded-lg px-3 text-sm font-medium text-[var(--color-destructive)] transition-colors duration-150 hover:bg-[var(--research-surface)] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {leadershipTransferAction === "cancel" && <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />}
                  撤回邀请
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {leadershipTransferError && (
        <div className="research-error mb-4 rounded-lg px-3 py-2 text-sm" role="alert">
          {leadershipTransferError}
        </div>
      )}

      <ul className="grid gap-1">
        {members.map((member) => {
          const isActualProjectMember = isProjectMember(member);
          const isSelf = isActualProjectMember && currentUserId === member.user_id;
          const isSelfRemoval = isSelf && member.role !== "owner";
          const canRemove =
            hasProject
            && isActualProjectMember
            && !isReadOnlyMode
            && (isSelfRemoval || ((isOwner || isAdmin) && member.role !== "owner" && !isSelf));
          const memberKey = isActualProjectMember ? member.id : `${member.username}-${member.role}`;
          const memberRoleLabel = member.member_role_label?.trim();
          const isPendingNominee =
            isActualProjectMember
            && visiblePendingLeadershipTransfer?.nominee.user_id === member.user_id;
          const canNominate =
            hasProject
            && isActualProjectMember
            && !isReadOnlyMode
            && member.active !== false
            && member.role !== "owner"
            && (
              (!visiblePendingLeadershipTransfer && !pendingLeadershipTransfer && (isOwner || isAdmin))
              || Boolean(visiblePendingLeadershipTransfer?.can_replace && !isPendingNominee)
            );
          const nominateAction = isActualProjectMember ? `nominate:${member.user_id}` : "";

          return (
            <li
              key={memberKey}
              className="rounded-lg px-2 py-2 transition-colors duration-150 hover:bg-[var(--research-head)]"
            >
              <div className="flex items-center gap-3">
                <span
                  className={cn(
                    "flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-sm font-medium",
                    member.role === "owner"
                      ? "border-[var(--research-edge)] bg-[var(--research-surface)] text-[var(--paper-foreground)]"
                      : "border-[var(--research-line)] bg-[var(--research-chip)] text-[var(--research-muted)]"
                  )}
                >
                  {getUserIdentityInitial(member)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-base font-medium text-[var(--paper-foreground)]">
                    {formatUserIdentity(member)}
                  </p>
                  <p className="flex min-w-0 items-center gap-1.5 text-sm text-[var(--research-muted)]">
                    <span
                      className={cn(
                        "shrink-0",
                        member.role === "owner" && "font-medium text-[var(--paper-foreground)]"
                      )}
                    >
                      {getRoleLabel(member.role)}
                    </span>
                    {memberRoleLabel && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{memberRoleLabel}</span>
                      </>
                    )}
                  </p>
                </div>
              </div>
              {(canNominate || canRemove) && (
                <div className="mt-2 flex flex-wrap items-center gap-2 pl-12">
                  {canNominate && (
                    <button
                      type="button"
                      onClick={() => {
                        if (isActualProjectMember) {
                          onRequestLeadershipTransfer(member);
                        }
                      }}
                      disabled={isLeadershipTransferPending}
                      className="research-button inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {leadershipTransferAction === nominateAction && (
                        <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />
                      )}
                      {visiblePendingLeadershipTransfer ? "更换人选" : "邀请接任组长"}
                    </button>
                  )}
                  {canRemove && (
                    <button
                      onClick={() => {
                        if (isActualProjectMember) {
                          onRequestRemoveMember(member);
                        }
                      }}
                      className="inline-flex h-8 items-center rounded-lg px-2.5 text-sm font-medium text-[var(--color-destructive)] transition-colors duration-150 hover:bg-[var(--research-surface)]"
                    >
                      {isSelfRemoval ? "退出" : "移除"}
                    </button>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {canManageProject && formerMembers.length > 0 && (
        <details className="mt-4 border-t border-[var(--research-line)] pt-4">
          <summary className="cursor-pointer text-sm font-medium text-[var(--research-muted)]">
            已退出成员（{formerMembers.length}）
          </summary>

          {restoreMemberError && (
            <div role="alert" className="research-error mt-2 rounded-lg px-3 py-2 text-sm">{restoreMemberError}</div>
          )}

          <ul className="research-details-body mt-2 grid gap-1">
            {formerMembers.map((member) => (
              <li key={member.id} className="flex items-center gap-3 rounded-lg px-2 py-2">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--research-line)] bg-[var(--research-chip)] text-sm font-medium text-[var(--research-muted)]">
                  {getUserIdentityInitial(member)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-base font-medium text-[var(--paper-foreground)]">
                    {formatUserIdentity(member)}
                  </p>
                  <p className="truncate text-sm text-[var(--research-muted)]">
                    {member.removed_at ? `${formatProjectDate(member.removed_at)} 退出` : "已离开课题"}
                  </p>
                </div>
                <button
                  onClick={() => void onRestoreFormerMember(member)}
                  disabled={isAddingFormerMemberId === member.user_id}
                  className="research-button inline-flex h-8 shrink-0 items-center gap-1 rounded-lg px-2.5 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isAddingFormerMemberId === member.user_id && (
                    <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />
                  )}
                  重新添加
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </ResearchSectionCard>
  );
}
