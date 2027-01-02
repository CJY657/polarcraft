/**
 * Leadership Transfer Helpers
 * 组长转让辅助
 *
 * Reading and expiring the pending transfer stored on a topic. Shared by the
 * transfer endpoints and the topic view, which clears an expired invitation
 * before deciding what to show.
 */

import { NotificationModel } from '../models/notification.model.js';
import { ResearchModel, type PendingLeadershipTransfer, type ProjectDocument } from '../models/research.model.js';

export function getPendingLeadershipTransfer(
  project: Pick<ProjectDocument, 'pending_leadership_transfer'> | null
): PendingLeadershipTransfer | null {
  const pending = project?.pending_leadership_transfer;
  if (
    !pending
    || typeof pending.id !== 'string'
    || typeof pending.outgoing_owner_user_id !== 'string'
    || typeof pending.nominee_user_id !== 'string'
    || typeof pending.initiated_by_user_id !== 'string'
    || typeof pending.invitation_notification_id !== 'string'
  ) {
    return null;
  }
  return pending as PendingLeadershipTransfer;
}

function isLeadershipTransferExpired(
  transfer: PendingLeadershipTransfer,
  now: Date = new Date()
): boolean {
  const expiresAt = new Date(transfer.expires_at).getTime();
  return !Number.isFinite(expiresAt) || expiresAt <= now.getTime();
}

export async function deleteLeadershipTransferInvitation(
  transfer: PendingLeadershipTransfer | null | undefined
): Promise<void> {
  if (!transfer?.invitation_notification_id) {
    return;
  }
  await NotificationModel.deleteNotification(
    transfer.invitation_notification_id,
    transfer.nominee_user_id
  );
}

export async function clearExpiredLeadershipTransfer(
  projectId: string,
  transfer: PendingLeadershipTransfer,
  now: Date = new Date()
): Promise<boolean> {
  if (!isLeadershipTransferExpired(transfer, now)) {
    return false;
  }

  const cleared = await ResearchModel.clearExpiredLeadershipTransfer(projectId, transfer.id, now);
  await deleteLeadershipTransferInvitation(cleared);
  return true;
}
