import { useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/utils/classNames';
import { ProjectLifecycleBadges } from '../../projectLifecycle';
import { splitResearchItems } from '../../pages/researchProjectViewModel';
import type { ProjectDiscussionOutline } from './ProjectDiscussionSection';
import {
  buildProjectIssue,
  getProjectFirstStep,
  getProjectIssueStateMeta,
  type ProjectIssueRoleOption,
  type ProjectIssueSource,
} from './projectIssue';
import { ProjectRoleBadge } from './ProjectRoleBadge';
import { ResearchChip } from '../shared/ResearchChip';

interface ProjectIssuePreviewProps {
  project: ProjectIssueSource;
  className?: string;
  showCurrentGapAndFirstStep?: boolean;
}

interface ProjectIssueDetailProps {
  project: ProjectIssueSource;
  outline?: ProjectDiscussionOutline;
  canManageQuestions?: boolean;
  onManageQuestions?: () => void;
  className?: string;
}

const ISSUE_STATE_DOT: Record<string, string> = {
  open: 'var(--research-positive)',
  closed: 'var(--research-muted)',
  draft: 'var(--research-muted)',
};

const sheetLabelClass = 'mb-2 text-sm font-medium text-[var(--research-muted)]';

function IssueList({
  items,
  fallback,
  maxItems,
}: {
  items: string[];
  fallback: string;
  maxItems?: number;
}) {
  const visibleItems = items.length > 0 ? items : [fallback];
  const renderedItems = typeof maxItems === 'number' ? visibleItems.slice(0, maxItems) : visibleItems;

  return (
    <div className="flex flex-wrap gap-2">
      {renderedItems.map((item) => (
        <ResearchChip key={item}>{item}</ResearchChip>
      ))}
    </div>
  );
}

function IssueRoleList({
  options,
  fallbackItems,
  fallback,
  maxItems,
}: {
  options: ProjectIssueRoleOption[];
  fallbackItems: string[];
  fallback: string;
  maxItems?: number;
}) {
  const visibleOptions = typeof maxItems === 'number' ? options.slice(0, maxItems) : options;

  if (visibleOptions.length > 0) {
    return (
      <div className="flex flex-wrap gap-2">
        {visibleOptions.map((option, index) => (
          <ProjectRoleBadge key={option.id} seed={index} className="text-sm">
            {option.label}
          </ProjectRoleBadge>
        ))}
      </div>
    );
  }

  return <IssueList items={fallbackItems} fallback={fallback} maxItems={maxItems} />;
}

function FoldToggle({
  expanded,
  onClick,
  children,
  className,
}: {
  expanded: boolean;
  onClick: () => void;
  children: ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-expanded={expanded}
      className={cn(
        'inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-sm text-[var(--research-muted)] transition-colors duration-150 hover:bg-[var(--research-head)] hover:text-[var(--paper-foreground)]',
        className
      )}
    >
      {children}
      <ChevronDown
        className={cn('h-4 w-4 transition-transform duration-150', expanded && 'rotate-180')}
        strokeWidth={1.5}
        aria-hidden="true"
      />
    </button>
  );
}

function SheetTab({ sheetId, label, onFocus }: { sheetId: string; label: string; onFocus: (sheetId: string) => void }) {
  return (
    <span
      role="button"
      tabIndex={0}
      onClick={() => onFocus(sheetId)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onFocus(sheetId);
        }
      }}
      className="research-notebook-tab"
      title={label}
    >
      {label}
    </span>
  );
}

export function ProjectIssueStateBadge({
  status,
  className,
}: {
  status: string;
  className?: string;
}) {
  const state = getProjectIssueStateMeta(status);

  return (
    <span className={cn('research-status', className)} data-issue-state={state.key}>
      <span
        className="research-status-dot"
        style={{ background: ISSUE_STATE_DOT[state.key] }}
        aria-hidden="true"
      />
      {state.label}
    </span>
  );
}

export function ProjectIssuePreview({
  project,
  className,
  showCurrentGapAndFirstStep = true,
}: ProjectIssuePreviewProps) {
  const issue = buildProjectIssue(project);

  return (
    <div className={cn('research-panel-soft rounded-xl p-4', className)}>
      <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2">
        {issue.issueNumberLabel && <span className="research-tag">{issue.issueNumberLabel}</span>}
        {issue.state.key === 'open' && <ProjectIssueStateBadge status={project.status} />}
        <ProjectLifecycleBadges status={project.status} isDormant={project.is_dormant} />
        <span className="text-sm text-[var(--research-muted)]">
          <span>{issue.difficultyLabel}</span>
          <span aria-hidden="true"> · </span>
          <span>{issue.recruitmentState}</span>
        </span>
      </div>

      <div className="space-y-4">
        {showCurrentGapAndFirstStep && (
          <div>
            <p className={sheetLabelClass}>当前缺口</p>
            <IssueRoleList
              options={issue.missingRoleOptions}
              fallbackItems={issue.missingRoleItems}
              fallback={issue.missingRoles}
              maxItems={4}
            />
          </div>
        )}

        <div>
          <p className={sheetLabelClass}>适合角色</p>
          <IssueList items={issue.roleItems} fallback={issue.roles} maxItems={4} />
        </div>

        {showCurrentGapAndFirstStep && (
          <div className="border-t border-[var(--research-line)] pt-4">
            <p className="text-sm font-medium text-[var(--research-muted)]">第一步</p>
            <p className="mt-1 text-base leading-6 text-[var(--paper-foreground)]">
              {getProjectFirstStep(project)}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export function ProjectIssueDetail({
  project,
  outline,
  canManageQuestions = false,
  onManageQuestions,
  className,
}: ProjectIssueDetailProps) {
  const issue = buildProjectIssue(project);
  const recruitmentRequirements = project.recruitment_requirements?.trim();
  const requirementItems = (recruitmentRequirements ?? '')
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean);

  const questions = outline?.questions ?? splitResearchItems(project.research_questions_zh);
  const hypotheses = outline?.hypotheses ?? splitResearchItems(project.research_hypotheses_zh);
  const basicPlan = (outline?.basicPlan ?? project.basic_plan_zh ?? '').trim();
  const extendedPlan = (outline?.extendedPlan ?? project.extended_plan_zh ?? '').trim();
  const hasBasicPlan = Boolean(basicPlan);
  const hasExtendedPlan = Boolean(extendedPlan);
  const pairCount = Math.max(questions.length, hypotheses.length);
  const showQuestionHypothesisCard = pairCount > 0 || canManageQuestions;

  // 手账单页收起/展开状态
  const [foldedSheets, setFoldedSheets] = useState<Record<string, boolean>>({});
  // 问题 ↔ 猜想防溢出：题号书签筛选 + 超过 2 组时的叠纸夹层展开
  const [selectedQhIndex, setSelectedQhIndex] = useState<number | 'all'>('all');
  const [isExtraQhOpen, setIsExtraQhOpen] = useState(false);
  // 研究目标防溢出：超过 3 条时折叠后续目标
  const [isExtraObjectivesOpen, setIsExtraObjectivesOpen] = useState(false);
  // 实验方案活页顶签切换（基础实验 vs 进阶探索）
  const [activePlanTab, setActivePlanTab] = useState<'basic' | 'extended'>('basic');
  // 入组手账附页折页袋（阶段小成果 / 互评标准 / 投入时间）展开状态
  const [isAppendixOpen, setIsAppendixOpen] = useState(false);

  const toggleSheetFold = (sheetId: string) => {
    setFoldedSheets((current) => ({
      ...current,
      [sheetId]: !current[sheetId],
    }));
  };

  const focusSheet = (sheetId: string) => {
    setFoldedSheets((current) => ({
      ...current,
      [sheetId]: false,
    }));
    document.getElementById(sheetId)?.scrollIntoView({
      behavior: 'smooth',
      block: 'center',
    });
  };

  const renderSheetFold = (sheetId: string) => (
    <FoldToggle expanded={!foldedSheets[sheetId]} onClick={() => toggleSheetFold(sheetId)}>
      {foldedSheets[sheetId] ? '展开' : '收起'}
    </FoldToggle>
  );

  const appendixCells = [
    {
      step: '阶段成果',
      text: issue.minDeliverables,
    },
    {
      step: '评价标准',
      text: issue.reviewCriteria,
    },
    {
      step: '时间与要求',
      text: issue.timeline,
      extraItems: requirementItems,
    },
  ];

  const extraQhCount = Math.max(pairCount - 2, 0);
  const extraQhRange = extraQhCount === 1 ? 'Q3' : `Q3–Q${pairCount}`;
  const extraObjectiveCount = Math.max(issue.objectiveItems.length - 3, 0);
  const effectivePlanTab =
    activePlanTab === 'extended' && hasExtendedPlan
      ? 'extended'
      : hasBasicPlan
        ? 'basic'
        : 'extended';

  const bookmarkClass = (selected: boolean) =>
    cn(
      'h-8 rounded-md border px-2.5 text-sm font-medium tabular-nums transition-colors duration-150',
      selected
        ? 'border-[var(--research-edge)] bg-[var(--research-ink)] text-[var(--research-ink-fg)]'
        : 'border-[var(--research-line)] bg-[var(--research-head)] text-[var(--paper-foreground)] hover:bg-[var(--research-surface)]'
    );

  return (
    <div className={cn('research-notebook-stack', className)} aria-label="议题正文">
      {/* 第 01 页手账：最新进展与议题价值 */}
      <section
        id="notebook-sheet-progress"
        className="research-notebook-sheet"
        data-folded={foldedSheets['notebook-sheet-progress'] ? 'true' : 'false'}
      >
        <SheetTab sheetId="notebook-sheet-progress" label="进展" onFocus={focusSheet} />

        <div className="research-notebook-head">
          <h2 className="text-lg font-semibold text-[var(--paper-foreground)]">
            {issue.progress ? '最新进展与议题价值' : '议题价值'}
          </h2>

          <div className="ml-auto flex flex-wrap items-center gap-2">
            {renderSheetFold('notebook-sheet-progress')}
          </div>
        </div>

        {!foldedSheets['notebook-sheet-progress'] && (
          <div>
            {issue.progress ? (
              <>
                <div className="research-qh-box">
                  <p className={sheetLabelClass}>最新进展</p>
                  <p className="whitespace-pre-wrap text-base font-medium leading-7 text-[var(--paper-foreground)]">
                    {issue.progress}
                  </p>
                </div>
                <div className="mt-4 border-t border-[var(--research-line)] pt-4">
                  <p className={sheetLabelClass}>议题价值</p>
                  <p className="whitespace-pre-wrap text-base leading-7 text-[var(--paper-foreground)]">
                    {issue.value}
                  </p>
                </div>
              </>
            ) : (
              <p className="whitespace-pre-wrap text-base leading-7 text-[var(--paper-foreground)]">
                {issue.value}
              </p>
            )}
          </div>
        )}
      </section>

      {/* 第 02 页手账：核心科学问题 ↔ 研究假设 */}
      {showQuestionHypothesisCard && (
        <section
          id="notebook-sheet-hypothesis"
          className="research-notebook-sheet"
          data-folded={foldedSheets['notebook-sheet-hypothesis'] ? 'true' : 'false'}
        >
          <SheetTab sheetId="notebook-sheet-hypothesis" label="猜想" onFocus={focusSheet} />

          <div className="research-notebook-head">
            <h2 className="text-lg font-semibold text-[var(--paper-foreground)]">
              核心科学问题与研究假设
            </h2>

            <div className="ml-auto flex flex-wrap items-center gap-2">
              {pairCount > 0 && (
                <span className="px-1 text-sm tabular-nums text-[var(--research-muted)]">{pairCount} 组</span>
              )}
              {canManageQuestions && onManageQuestions && (
                <button
                  type="button"
                  onClick={onManageQuestions}
                  className="research-button inline-flex h-8 items-center rounded-lg px-3 text-sm font-medium"
                >
                  管理问题
                </button>
              )}
              {renderSheetFold('notebook-sheet-hypothesis')}
            </div>
          </div>

          {!foldedSheets['notebook-sheet-hypothesis'] && (
            <div>
              {pairCount > 0 ? (
                <>
                  {pairCount > 2 && (
                    <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="按问题编号筛选">
                      <button
                        type="button"
                        onClick={() => setSelectedQhIndex('all')}
                        className={bookmarkClass(selectedQhIndex === 'all')}
                      >
                        全部 ({pairCount})
                      </button>
                      {Array.from({ length: pairCount }).map((_, idx) => (
                        <button
                          key={`qh-bm-${idx}`}
                          type="button"
                          onClick={() => setSelectedQhIndex(idx)}
                          className={bookmarkClass(selectedQhIndex === idx)}
                        >
                          Q{idx + 1}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="flex flex-col gap-4">
                    {Array.from({ length: pairCount }).map((_, index) => {
                      const question = questions[index];
                      const hypothesis = hypotheses[index];
                      const isHiddenByOverflow =
                        selectedQhIndex === 'all'
                          ? index >= 2 && !isExtraQhOpen
                          : selectedQhIndex !== index;

                      return (
                        <div
                          key={`qh-pair-${index}`}
                          hidden={isHiddenByOverflow}
                          className="research-qh-matrix"
                        >
                          <div className="research-qh-box">
                            <p className={sheetLabelClass}>Q{index + 1} · 研究问题</p>
                            {question ? (
                              <p className="whitespace-pre-wrap text-base font-medium leading-7 text-[var(--paper-foreground)]">
                                {question}
                              </p>
                            ) : (
                              <p className="text-base text-[var(--research-muted)]">待补充研究问题</p>
                            )}
                          </div>

                          <div className="research-qh-box-hypothesis">
                            <p className={sheetLabelClass}>H{index + 1} · 对应假设</p>
                            {hypothesis ? (
                              <p className="whitespace-pre-wrap text-base font-medium leading-7 text-[var(--paper-foreground)]">
                                {hypothesis}
                              </p>
                            ) : (
                              <p className="text-base text-[var(--research-muted)]">待补充对应假设</p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {extraQhCount > 0 && selectedQhIndex === 'all' && (
                    <button
                      type="button"
                      onClick={() => setIsExtraQhOpen((open) => !open)}
                      aria-expanded={isExtraQhOpen}
                      className="research-stacked-pocket"
                    >
                      <span className="text-base font-medium text-[var(--paper-foreground)]">
                        {isExtraQhOpen
                          ? `已展开全部 ${pairCount} 组`
                          : `还有 ${extraQhCount} 组问题与假设（${extraQhRange}）`}
                      </span>
                      <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-sm text-[var(--research-muted)]">
                        {isExtraQhOpen ? '收起' : '展开全部'}
                        <ChevronDown
                          className={cn('h-4 w-4 transition-transform duration-150', isExtraQhOpen && 'rotate-180')}
                          strokeWidth={1.5}
                          aria-hidden="true"
                        />
                      </span>
                    </button>
                  )}
                </>
              ) : (
                <div className="rounded-xl border border-dashed border-[var(--research-line)] bg-[var(--research-head)] px-4 py-4 text-base text-[var(--research-muted)]">
                  暂未添加研究问题与假设
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* 第 03 页手账：研究目标与实验路线 */}
      <section
        id="notebook-sheet-experiment"
        className="research-notebook-sheet"
        data-folded={foldedSheets['notebook-sheet-experiment'] ? 'true' : 'false'}
      >
        <SheetTab sheetId="notebook-sheet-experiment" label="实验" onFocus={focusSheet} />

        <div className="research-notebook-head">
          <h2 className="text-lg font-semibold text-[var(--paper-foreground)]">
            研究目标与实验路线
          </h2>

          <div className="ml-auto flex flex-wrap items-center gap-2">
            {renderSheetFold('notebook-sheet-experiment')}
          </div>
        </div>

        {!foldedSheets['notebook-sheet-experiment'] && (
          <div
            className={cn(
              'grid items-start gap-6',
              (hasBasicPlan || hasExtendedPlan) && 'xl:grid-cols-2'
            )}
          >
            <div>
              <h3 className="mb-3 text-sm font-medium text-[var(--research-muted)]">
                研究目标
              </h3>
              <ol className="flex flex-col gap-3">
                {issue.objectiveItems.map((objective, index) => (
                  <li
                    key={objective}
                    hidden={index >= 3 && !isExtraObjectivesOpen}
                    className="flex items-start gap-3"
                  >
                    <span className="research-step-dot">{index + 1}</span>
                    <p className="flex-1 pt-0.5 text-base leading-6 text-[var(--paper-foreground)]">
                      {objective}
                    </p>
                  </li>
                ))}
              </ol>

              {extraObjectiveCount > 0 && (
                <FoldToggle
                  expanded={isExtraObjectivesOpen}
                  onClick={() => setIsExtraObjectivesOpen((open) => !open)}
                  className="-ml-2.5 mt-3"
                >
                  {isExtraObjectivesOpen
                    ? '收起其余目标'
                    : `展开其余 ${extraObjectiveCount} 项研究目标`}
                </FoldToggle>
              )}
            </div>

            {(hasBasicPlan || hasExtendedPlan) && (
              <div className="research-plan-folder">
                {hasBasicPlan && hasExtendedPlan ? (
                  <div className="research-plan-tabs" role="tablist" aria-label="切换实验阶段路线">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={effectivePlanTab === 'basic'}
                      onClick={() => setActivePlanTab('basic')}
                      className="research-plan-tab"
                    >
                      基础实验
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={effectivePlanTab === 'extended'}
                      onClick={() => setActivePlanTab('extended')}
                      className="research-plan-tab"
                    >
                      进阶探索
                    </button>
                  </div>
                ) : null}

                {hasBasicPlan && (
                  <div
                    hidden={hasExtendedPlan && effectivePlanTab !== 'basic'}
                    className="p-4"
                  >
                    {!hasExtendedPlan && <p className={sheetLabelClass}>基础实验</p>}
                    <p className="whitespace-pre-wrap text-base leading-7 text-[var(--paper-foreground)]">
                      {basicPlan}
                    </p>
                  </div>
                )}

                {hasExtendedPlan && (
                  <div
                    hidden={hasBasicPlan && effectivePlanTab !== 'extended'}
                    className="p-4"
                  >
                    {!hasBasicPlan && <p className={sheetLabelClass}>进阶探索</p>}
                    <p className="whitespace-pre-wrap text-base leading-7 text-[var(--paper-foreground)]">
                      {extendedPlan}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </section>

      {/* 第 04 页手账：加入指南与合作约定 */}
      <section
        id="notebook-sheet-join"
        className="research-notebook-sheet"
        data-folded={foldedSheets['notebook-sheet-join'] ? 'true' : 'false'}
      >
        <SheetTab sheetId="notebook-sheet-join" label="入组" onFocus={focusSheet} />

        <div className="research-notebook-head">
          <h2 className="text-lg font-semibold text-[var(--paper-foreground)]">
            加入指南与合作约定
          </h2>

          <div className="ml-auto flex flex-wrap items-center gap-x-3 gap-y-2">
            <ProjectLifecycleBadges status={project.status} isDormant={project.is_dormant} />
            <span className="text-sm text-[var(--research-muted)]">
              <span>{issue.difficultyLabel}</span>
          <span aria-hidden="true"> · </span>
          <span>{issue.recruitmentState}</span>
            </span>
            {renderSheetFold('notebook-sheet-join')}
          </div>
        </div>

        {!foldedSheets['notebook-sheet-join'] && (
          <div>
            <div
              className="grid gap-4 md:max-lg:grid-cols-2 xl:grid-cols-2"
              aria-label="议题协作信息"
            >
              <div className="research-qh-box flex flex-col gap-4">
                <div>
                  <h3 className={sheetLabelClass}>当前缺口</h3>
                  <IssueRoleList
                    options={issue.missingRoleOptions}
                    fallbackItems={issue.missingRoleItems}
                    fallback={issue.missingRoles}
                  />
                </div>

                <div className="border-t border-[var(--research-line)] pt-4">
                  <h3 className={sheetLabelClass}>适合角色</h3>
                  <IssueList items={issue.roleItems} fallback={issue.roles} />
                </div>
              </div>

              <div className="research-qh-box">
                <h3 className={sheetLabelClass}>上手第一步</h3>
                <p className="whitespace-pre-wrap text-base font-medium leading-7 text-[var(--paper-foreground)]">
                  {issue.beginnerSteps}
                </p>
              </div>
            </div>

            <div className="research-appendix-pocket">
              <button
                type="button"
                onClick={() => setIsAppendixOpen((open) => !open)}
                aria-expanded={isAppendixOpen}
                className="research-appendix-trigger"
              >
                <span>合作约定（阶段成果 · 评价标准 · 时间与要求）</span>
                <span className="inline-flex shrink-0 items-center gap-1 text-sm font-normal text-[var(--research-muted)]">
                  {isAppendixOpen ? '收起' : '展开'}
                  <ChevronDown
                    className={cn('h-4 w-4 transition-transform duration-150', isAppendixOpen && 'rotate-180')}
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                </span>
              </button>

              <div
                className="research-appendix-wrap"
                data-open={isAppendixOpen ? 'true' : 'false'}
              >
                <div className="research-appendix-inner">
                  <div className="research-appendix-grid">
                    {appendixCells.map((cell) => (
                      <div key={cell.step} className="research-contract-cell">
                        <h4 className={sheetLabelClass}>{cell.step}</h4>
                        <p className="whitespace-pre-wrap text-base leading-7 text-[var(--paper-foreground)]">
                          {cell.text}
                        </p>
                        {cell.extraItems && cell.extraItems.length > 0 && (
                          <ul className="mt-3 list-disc space-y-1 border-t border-[var(--research-line)] pt-3 pl-4 text-base leading-7 text-[var(--paper-foreground)]">
                            {cell.extraItems.map((item) => (
                              <li key={item}>{item}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
