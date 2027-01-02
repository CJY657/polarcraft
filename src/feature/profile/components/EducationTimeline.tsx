/**
 * Education Timeline Component
 * 教育经历时间线组件
 */

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pencil, Trash2, Plus, GraduationCap } from 'lucide-react';
import { useTheme } from '@/contexts/ThemeContext';
import { cn } from '@/utils/classNames';
import type { CreateEducationInput, UserEducation } from '@/lib/profile.service';
import { EducationFormDialog } from './EducationFormDialog';

interface EducationTimelineProps {
  educations: UserEducation[];
  onAdd: (data: CreateEducationInput) => Promise<void>;
  onUpdate: (id: string, data: CreateEducationInput) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  isLoading?: boolean;
}

export function EducationTimeline({
  educations,
  onAdd,
  onUpdate,
  onDelete,
  isLoading,
}: EducationTimelineProps) {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingEducation, setEditingEducation] = useState<UserEducation | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleOpenAdd = () => {
    setEditingEducation(null);
    setIsDialogOpen(true);
  };

  const handleOpenEdit = (education: UserEducation) => {
    setEditingEducation(education);
    setIsDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setIsDialogOpen(false);
    setEditingEducation(null);
  };

  const handleSubmit = async (data: CreateEducationInput) => {
    if (editingEducation) {
      await onUpdate(editingEducation.id, data);
    } else {
      await onAdd(data);
    }
    handleCloseDialog();
  };

  const handleDelete = async (id: string) => {
    if (window.confirm(t('profile.education.confirmDelete'))) {
      setDeletingId(id);
      try {
        await onDelete(id);
      } finally {
        setDeletingId(null);
      }
    }
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return t('profile.education.present');
    const date = new Date(dateStr);
    return `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, '0')}`;
  };

  const getDegreeLabel = (level: string | null) => {
    if (!level) return '';
    const labels: Record<string, string> = {
      bachelor: t('profile.education.bachelor'),
      master: t('profile.education.master'),
      phd: t('profile.education.phd'),
      other: t('profile.education.other'),
    };
    return labels[level] || level;
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-[var(--paper-foreground)]">
          {t('profile.education.title')}
        </h2>
        <button
          type="button"
          onClick={handleOpenAdd}
          disabled={isLoading}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium transition-colors disabled:opacity-60',
            isDark
              ? 'bg-[var(--paper-accent)] text-[#0d1b1d] hover:bg-[var(--paper-accent-strong)]'
              : 'bg-[#0a0a0a] text-white hover:bg-[#1f1f1f]',
          )}
        >
          <Plus className="w-4 h-4" />
          {t('profile.education.add')}
        </button>
      </div>

      {/* Timeline */}
      {educations.length === 0 ? (
        <div
          className={cn(
            'rounded-xl border border-dashed py-8 text-center text-sm text-[var(--paper-muted)]',
            isDark
              ? 'border-[var(--paper-border)] bg-[var(--paper-surface-strong)]'
              : 'border-[#ded8c6] bg-[#faf5e8]',
          )}
        >
          <GraduationCap className="mx-auto mb-2.5 h-10 w-10 opacity-55" />
          <p>{t('profile.education.empty')}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {educations.map((education) => (
            <div
              key={education.id}
              className={cn(
                'relative rounded-xl border p-4 transition-colors',
                isDark
                  ? 'border-[var(--paper-border)] bg-[var(--paper-surface-strong)]'
                  : 'border-[#e5e0d0] bg-[#faf5e8]',
                isLoading && deletingId === education.id && 'opacity-50',
              )}
            >
              {/* Timeline connector */}
              <div
                className={cn(
                  'absolute left-0 top-0 bottom-0 w-1 rounded-l-xl',
                  education.is_current
                    ? 'bg-[#2a9d8f]'
                    : isDark
                      ? 'bg-white/20'
                      : 'bg-[#d4cebc]',
                )}
              />

              {/* Content */}
              <div className="pl-3">
                {/* Date range */}
                <div className="mb-1 text-sm text-[var(--paper-muted)]">
                  {formatDate(education.start_date)} - {formatDate(education.end_date)}
                  {education.is_current && (
                    <span
                      className={cn(
                        'ml-2 rounded-full px-2 py-0.5 text-xs font-medium',
                        isDark
                          ? 'bg-emerald-400/15 text-emerald-300'
                          : 'bg-[#e3f3ec] text-[#175943]',
                      )}
                    >
                      {t('profile.education.present')}
                    </span>
                  )}
                </div>

                {/* Organization and Major */}
                <div className="font-medium text-[var(--paper-foreground)]">
                  {education.organization} · {education.major}
                </div>

                {/* Degree level */}
                {education.degree_level && (
                  <div className="mt-1 text-sm text-[var(--paper-muted)]">
                    {getDegreeLabel(education.degree_level)}
                  </div>
                )}

                {/* Actions */}
                <div className="mt-3 flex items-center gap-2">
                  <button
                    type="button"
                    aria-label={`编辑 ${education.organization}`}
                    onClick={() => handleOpenEdit(education)}
                    disabled={isLoading}
                    className={cn(
                      'rounded-lg p-1.5 transition-colors',
                      isDark
                        ? 'text-[var(--paper-muted)] hover:bg-white/10 hover:text-[var(--paper-foreground)]'
                        : 'text-[#6a6a6a] hover:bg-[#ebe6d6] hover:text-[#0a0a0a]',
                    )}
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={`删除 ${education.organization}`}
                    onClick={() => handleDelete(education.id)}
                    disabled={isLoading}
                    className={cn(
                      'rounded-lg p-1.5 transition-colors',
                      isDark
                        ? 'text-[var(--paper-muted)] hover:bg-red-500/15 hover:text-red-300'
                        : 'text-[#6a6a6a] hover:bg-red-50 hover:text-red-600',
                    )}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Form Dialog */}
      <EducationFormDialog
        isOpen={isDialogOpen}
        onClose={handleCloseDialog}
        onSubmit={handleSubmit}
        education={editingEducation}
        isLoading={isLoading}
      />
    </div>
  );
}
