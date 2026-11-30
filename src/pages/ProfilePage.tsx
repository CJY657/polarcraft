/**
 * Profile Page (Personal Center)
 * 个人中心页面
 */

import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  User,
  Mail,
  Calendar,
  FileText,
  Edit,
  KeyRound,
  GraduationCap,
  CheckCircle2,
} from 'lucide-react';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { formatUserIdentity } from '@/lib/identity';
import { cn } from '@/utils/classNames';
import { PersistentHeader } from '@/components/shared/PersistentHeader';
import { EducationTimeline } from '@/feature/profile/components/EducationTimeline';
import { ProfileLearningSection } from '@/feature/profile/components/ProfileLearningSection';
import { ProfileEditDialog } from '@/feature/profile/components/ProfileEditDialog';
import { PasswordChangeDialog } from '@/feature/profile/components/PasswordChangeDialog';
import { useProfileStore } from '@/stores/profileStore';

export default function ProfilePage() {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const { user, refreshUser } = useAuth();
  const {
    educations,
    applications,
    isLoading,
    error,
    fetchEducations,
    addEducation,
    updateEducation,
    deleteEducation,
    fetchApplications,
    withdrawApplication,
    clearError,
  } = useProfileStore();

  // Dialog & feedback states
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isPasswordDialogOpen, setIsPasswordDialogOpen] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const displayName = formatUserIdentity(user);

  useEffect(() => {
    fetchEducations();
    fetchApplications();
  }, [fetchEducations, fetchApplications]);

  const formatDate = (dateStr: string) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      pending: isDark
        ? 'bg-amber-400/15 text-amber-200'
        : 'bg-[#f5e7c4] text-[#6e4d0b]',
      approved: isDark
        ? 'bg-emerald-400/15 text-emerald-300'
        : 'bg-[#e3f3ec] text-[#175943]',
      rejected: isDark
        ? 'bg-red-500/15 text-red-300'
        : 'bg-red-100 text-red-700',
      withdrawn: isDark
        ? 'bg-white/10 text-[var(--paper-muted)]'
        : 'bg-[#ebe6d6] text-[#6a6a6a]',
    };
    return styles[status] || styles.pending;
  };

  const getStatusText = (status: string) => {
    const texts: Record<string, string> = {
      pending: t('profile.application.pending'),
      approved: t('profile.application.approved'),
      rejected: t('profile.application.rejected'),
      withdrawn: t('profile.application.withdrawn'),
    };
    return texts[status] || status;
  };

  const handleProfileSaveSuccess = async () => {
    await refreshUser();
    setSaveNotice('个人资料已更新');
  };

  const panelClass = cn(
    'rounded-2xl border p-6 mb-6',
    isDark
      ? 'border-[var(--paper-border)] bg-[var(--paper-surface)]'
      : 'border-[#e5e0d0] bg-white',
  );

  const secondaryButtonClass = cn(
    'inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-medium transition-colors',
    isDark
      ? 'border-[var(--paper-border)] bg-[var(--paper-surface-strong)] text-[var(--paper-foreground)] hover:border-[var(--paper-accent)]'
      : 'border-[#ded8c6] bg-[#faf5e8] text-[#0a0a0a] hover:bg-[#f0ebd8]',
  );

  return (
    <div className="min-h-screen bg-[var(--paper-bg)] text-[var(--paper-foreground)]">
      <PersistentHeader
        moduleKey="profile"
        moduleNameKey={t('profile.title')}
        variant="glass"
      />

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        {/* Save Success Notice */}
        {saveNotice && (
          <div
            role="status"
            className={cn(
              'mb-6 flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm',
              isDark
                ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-200'
                : 'border-[#bddfd0] bg-[#ecf7f2] text-[#175943]',
            )}
          >
            <span className="inline-flex items-center gap-2 font-medium">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              {saveNotice}
            </span>
            <button
              type="button"
              onClick={() => setSaveNotice(null)}
              className="text-xs font-medium underline"
            >
              {t('common.close')}
            </button>
          </div>
        )}

        {/* Error Alert */}
        {error && (
          <div
            role="alert"
            className={cn(
              'mb-6 flex items-center justify-between gap-3 rounded-xl border p-4 text-sm',
              isDark
                ? 'border-red-500/30 bg-red-500/10 text-red-300'
                : 'border-red-200 bg-red-50 text-red-700',
            )}
          >
            <span>{error}</span>
            <button type="button" onClick={clearError} className="text-sm underline">
              {t('common.close')}
            </button>
          </div>
        )}

        {/* User Info Card */}
        <section className={panelClass}>
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-4">
              {/* Avatar */}
              <div
                className={cn(
                  'flex h-16 w-16 shrink-0 items-center justify-center rounded-full border',
                  isDark
                    ? 'border-[var(--paper-border)] bg-[var(--paper-surface-strong)]'
                    : 'border-[#e5e0d0] bg-[#faf5e8]',
                )}
              >
                {user?.avatar_url ? (
                  <img
                    src={user.avatar_url}
                    alt={displayName}
                    className="h-full w-full rounded-full object-cover"
                  />
                ) : (
                  <User className="h-8 w-8 text-[var(--paper-muted)]" />
                )}
              </div>

              {/* User Details */}
              <div className="min-w-0 flex-1">
                <h1 className="text-2xl font-bold text-[var(--paper-foreground)]">
                  {displayName}
                </h1>

                <div className="mt-2 space-y-1.5">
                  {user?.user_type && (
                    <div className="flex items-center gap-2 text-sm text-[var(--paper-muted)]">
                      <GraduationCap className="h-4 w-4 shrink-0" />
                      <span>账号身份：{user.user_type === 'teacher' ? '教师' : '学生'}</span>
                    </div>
                  )}

                  {user?.email && (
                    <div className="flex flex-wrap items-center gap-2 text-sm text-[var(--paper-muted)]">
                      <Mail className="h-4 w-4 shrink-0" />
                      <span className="break-all">{user.email}</span>
                      {user.email_verified && (
                        <span
                          className={cn(
                            'rounded-full px-2 py-0.5 text-xs font-medium',
                            isDark
                              ? 'bg-emerald-400/15 text-emerald-300'
                              : 'bg-[#e3f3ec] text-[#175943]',
                          )}
                        >
                          {t('profile.verified')}
                        </span>
                      )}
                    </div>
                  )}

                  <div className="flex items-center gap-2 text-sm text-[var(--paper-muted)]">
                    <Calendar className="h-4 w-4 shrink-0" />
                    <span>
                      {t('profile.joinedAt')} {formatDate(user?.created_at || '')}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-2 sm:shrink-0">
              <button
                type="button"
                onClick={() => setIsEditDialogOpen(true)}
                className={secondaryButtonClass}
              >
                <Edit className="h-4 w-4" />
                {t('profile.editProfile.button')}
              </button>
              <button
                type="button"
                onClick={() => setIsPasswordDialogOpen(true)}
                className={secondaryButtonClass}
              >
                <KeyRound className="h-4 w-4" />
                {t('profile.changePassword.button')}
              </button>
            </div>
          </div>
        </section>

        {/* Learning Record Section (12b) */}
        <ProfileLearningSection user={user} />

        {/* Education Section */}
        <section className={panelClass}>
          <EducationTimeline
            educations={educations}
            onAdd={async (data) => {
              await addEducation(data);
            }}
            onUpdate={async (id, data) => {
              await updateEducation(id, data);
            }}
            onDelete={deleteEducation}
            isLoading={isLoading}
          />
        </section>

        {/* Applications Section */}
        <section
          className={cn(
            'rounded-2xl border p-6',
            isDark
              ? 'border-[var(--paper-border)] bg-[var(--paper-surface)]'
              : 'border-[#e5e0d0] bg-white',
          )}
        >
          <h2 className="mb-4 text-lg font-semibold text-[var(--paper-foreground)]">
            {t('profile.application.myApplications')}
          </h2>

          {applications.length === 0 ? (
            <div
              className={cn(
                'rounded-xl border border-dashed py-8 text-center text-sm text-[var(--paper-muted)]',
                isDark
                  ? 'border-[var(--paper-border)] bg-[var(--paper-surface-strong)]'
                  : 'border-[#ded8c6] bg-[#faf5e8]',
              )}
            >
              <FileText className="mx-auto mb-2.5 h-10 w-10 opacity-55" />
              <p>{t('profile.application.noApplications')}</p>
            </div>
          ) : (
            <div className="space-y-3">
              {applications.map((app) => (
                <div
                  key={app.id}
                  className={cn(
                    'rounded-xl border p-4',
                    isDark
                      ? 'border-[var(--paper-border)] bg-[var(--paper-surface-strong)]'
                      : 'border-[#e5e0d0] bg-[#faf5e8]',
                  )}
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-medium text-[var(--paper-foreground)]">
                          {app.project_name || t('profile.application.unknownProject')}
                        </span>
                        <span
                          className={cn(
                            'rounded-full px-2.5 py-0.5 text-xs font-medium',
                            getStatusBadge(app.status),
                          )}
                        >
                          {getStatusText(app.status)}
                        </span>
                      </div>

                      <div className="mt-1 text-sm text-[var(--paper-muted)]">
                        {t('profile.application.appliedAt')} {formatDate(app.created_at)}
                      </div>

                      {app.review_notes && (
                        <div
                          className={cn(
                            'mt-2 rounded-lg p-2.5 text-sm',
                            isDark ? 'bg-white/5' : 'bg-[#f0ebd8]',
                          )}
                        >
                          {t('profile.application.reviewNotes')}: {app.review_notes}
                        </div>
                      )}
                    </div>

                    {app.status === 'pending' && (
                      <button
                        type="button"
                        onClick={() => withdrawApplication(app.id)}
                        disabled={isLoading}
                        className={cn(
                          'self-start rounded-xl border px-3.5 py-1.5 text-sm font-medium transition-colors disabled:opacity-60',
                          isDark
                            ? 'border-[var(--paper-border)] bg-[var(--paper-surface)] text-[var(--paper-foreground)] hover:border-red-400/50'
                            : 'border-[#ded8c6] bg-white text-[#3a3a3a] hover:bg-[#f0ebd8]',
                        )}
                      >
                        {t('profile.application.withdraw')}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Edit Profile Dialog */}
      <ProfileEditDialog
        isOpen={isEditDialogOpen}
        onClose={() => setIsEditDialogOpen(false)}
        onSuccess={handleProfileSaveSuccess}
        user={user}
      />

      {/* Change Password Dialog */}
      <PasswordChangeDialog
        isOpen={isPasswordDialogOpen}
        onClose={() => setIsPasswordDialogOpen(false)}
        username={user?.username || ''}
      />
    </div>
  );
}
