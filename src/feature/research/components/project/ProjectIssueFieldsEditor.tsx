import { cn } from '@/utils/classNames';
import {
  PROJECT_ISSUE_DIFFICULTY_OPTIONS,
  type ProjectIssueDifficulty,
} from './projectIssue';

export interface ProjectIssueFieldsValue {
  challenge_value_zh: string;
  challenge_objectives_zh: string;
  challenge_beginner_steps_zh: string;
  challenge_min_deliverables_zh: string;
  challenge_review_criteria_zh: string;
  challenge_timeline_zh: string;
  challenge_difficulty: ProjectIssueDifficulty;
  challenge_roles_zh: string;
  challenge_missing_roles_zh: string;
  challenge_progress_zh: string;
}

interface ProjectIssueFieldsEditorProps<T extends ProjectIssueFieldsValue> {
  value: T;
  onChange: (value: T) => void;
}

const issueFieldRows: Array<{
  key: keyof Omit<ProjectIssueFieldsValue, 'challenge_difficulty'>;
  label: string;
  placeholder: string;
  rows: number;
}> = [
  {
    key: 'challenge_value_zh',
    label: '研究意义',
    placeholder: '这个问题为什么值得研究？参与者能从中学到什么？',
    rows: 3,
  },
  {
    key: 'challenge_objectives_zh',
    label: '研究目标',
    placeholder: '每行一个目标，例如：建立变量记录表。',
    rows: 3,
  },
  {
    key: 'challenge_beginner_steps_zh',
    label: '入门步骤',
    placeholder: '每行一步，帮助新同学从第一轮观察开始。',
    rows: 3,
  },
  {
    key: 'challenge_min_deliverables_zh',
    label: '阶段成果要求',
    placeholder: '例如：观察记录、阶段小结、图片或数据。',
    rows: 3,
  },
  {
    key: 'challenge_review_criteria_zh',
    label: '评审标准',
    placeholder: '例如：实验步骤能否复现，数据是否支持结论。',
    rows: 3,
  },
  {
    key: 'challenge_timeline_zh',
    label: '时间安排',
    placeholder: '例如：第 1 周完成观察，第 2 周整理变量。',
    rows: 2,
  },
  {
    key: 'challenge_roles_zh',
    label: '组内分工',
    placeholder: '每行一个角色，例如：观察记录员、数据整理员。',
    rows: 3,
  },
  {
    key: 'challenge_missing_roles_zh',
    label: '招募需求',
    placeholder: '每行写一种角色和所需人数，例如：数据整理员 1 人。',
    rows: 3,
  },
  {
    key: 'challenge_progress_zh',
    label: '最新进展',
    placeholder: '例如：已完成第一轮观察，正在补充对照变量。',
    rows: 2,
  },
];

export const emptyProjectIssueFields: ProjectIssueFieldsValue = {
  challenge_value_zh: '',
  challenge_objectives_zh: '',
  challenge_beginner_steps_zh: '',
  challenge_min_deliverables_zh: '',
  challenge_review_criteria_zh: '',
  challenge_timeline_zh: '',
  challenge_difficulty: 'beginner',
  challenge_roles_zh: '',
  challenge_missing_roles_zh: '',
  challenge_progress_zh: '',
};

export function ProjectIssueFieldsEditor<T extends ProjectIssueFieldsValue>({
  value,
  onChange,
}: ProjectIssueFieldsEditorProps<T>) {
  const labelClassName = 'mb-1.5 block text-base font-medium text-[var(--paper-foreground)]';
  const inputClassName = 'research-input w-full rounded-lg px-3 py-2 text-base';

  return (
    <div className="research-panel-soft space-y-4 rounded-xl p-4">
      <div>
        <h3 className="text-lg font-semibold text-[var(--paper-foreground)]">
          议题与分工
        </h3>
        <p className="mt-1 text-base text-[var(--research-muted)]">
          写清研究目标、组内分工和预期成果，让新成员知道可以做什么、从哪里开始。
        </p>
      </div>

      <div>
        <label className={labelClassName}>议题难度</label>
        <select
          value={value.challenge_difficulty}
          onChange={(event) => onChange({ ...value, challenge_difficulty: event.target.value as ProjectIssueDifficulty })}
          className={inputClassName}
        >
          {PROJECT_ISSUE_DIFFICULTY_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      {issueFieldRows.map((field) => (
        <div key={field.key}>
          <label className={labelClassName}>{field.label}</label>
          <textarea
            value={value[field.key]}
            onChange={(event) => onChange({ ...value, [field.key]: event.target.value })}
            rows={field.rows}
            placeholder={field.placeholder}
            className={cn(inputClassName, 'resize-none')}
          />
        </div>
      ))}
    </div>
  );
}
