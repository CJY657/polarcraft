import type { AdminActivityResponse } from '@/lib/admin-user.service';
import type { UserType } from '@/lib/auth.service';
import { formatShortDateTime } from '@/lib/datetime.util';

function formatUserTypeLabel(userType: UserType | null): string {
  if (userType === 'student') return '学生';
  if (userType === 'teacher') return '教师';
  return '未分类';
}

function escapeCsvCell(value: string | number | null | undefined, guardFormula = false): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const safe = guardFormula && /^[=+\-@]/.test(raw) ? `'${raw}` : raw;
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function buildActivityReportCsv(result: AdminActivityResponse): string {
  const headers = [
    '排名',
    '姓名',
    '账号',
    '身份',
    '有效活动',
    '页面访问',
    '学习行为',
    '最近活动',
    '统计开始日期',
    '统计结束日期',
    '活跃天数',
  ];

  const rows = result.top_users.map((user, index) => [
    escapeCsvCell(index + 1),
    escapeCsvCell(user.display_name, true),
    escapeCsvCell(user.username, true),
    escapeCsvCell(formatUserTypeLabel(user.user_type)),
    escapeCsvCell(user.events),
    escapeCsvCell(user.pageviews),
    escapeCsvCell(user.learning_actions),
    escapeCsvCell(user.last_activity ? formatShortDateTime(user.last_activity) : '暂无记录'),
    escapeCsvCell(result.range.start),
    escapeCsvCell(result.range.end),
    escapeCsvCell(user.active_days),
  ]);

  return `\uFEFF${[headers.join(','), ...rows.map((row) => row.join(','))].join('\r\n')}`;
}
