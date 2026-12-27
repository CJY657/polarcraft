/**
 * WebsiteUpdatesDropdown Component
 * 网站更新下拉组件 - 展示最近的、用户可见的网站改动
 */

import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Megaphone, ChevronRight } from 'lucide-react';
import { cn } from '@/utils/classNames';
import { getStorageItem, setStorageItem } from '@/lib/storage';

const LAST_SEEN_STORAGE_KEY = 'polariscope.websiteUpdates.lastSeenId';
const MAX_VISIBLE_UPDATES = 5;

interface WebsiteUpdate {
  id: string;
  /** 中文展示日期 */
  date: string;
  title: string;
  description: string;
  /** 站内路由，可选 */
  href?: string;
}

// ponytail: 更新条目跟随部署手写维护，只保留最新 5 条；等更新频率超过发版频率再考虑后端接口与管理后台。
// 每次发布用户可见的新功能时，都必须在最前面添加通知，并使用新的 id（id 变化才会重新出现小圆点）。
const WEBSITE_UPDATES: WebsiteUpdate[] = [
  {
    id: '2026-12-27-performance-and-loading',
    date: '2026年12月27日',
    title: '全站性能优化，页面与实验加载更快',
    description:
      '实验目录、前沿应用、成果画廊与首页图片改为按需加载，翻看课件或切换内容时保留当前目录并只更新变化部分；基础课知识图谱与冰洲石双折射仿真在静止时不再持续重绘，减少卡顿与耗电；站内通知合并未读查询，页面回访可复用缓存资源，打开和切换页面都更顺畅。',
    href: '/',
  },
  {
    id: '2026-12-08-home-seven-modules',
    date: '2026年12月8日',
    title: '首页首屏同时展示七大模块',
    description:
      '基础课移入首页首屏，与经典实验、前沿应用、计算模拟、偏振挑战、成果展示、虚拟课题组并列展示：右侧上方保留偏振实验实拍图，下方是精简后的“基础课探索”入口，旁边放回冰洲石双折射实拍图，打开首页即可一眼看到全部七个模块。',
    href: '/',
  },
  {
    id: '2026-12-07-home-logged-in-layout',
    date: '2026年12月7日',
    title: '登录后首页同样先看到模块导览与基础课',
    description:
      '登录后的首页也改为先展示六大模块与偏振实验实拍图，基础课栏目紧随其下、首屏即可看到入口；“欢迎回来”学习工作台移到基础课下方，继续上次的实验、测验成绩与课题动态仍可一键进入。',
    href: '/',
  },
  {
    id: '2026-12-07-home-modules-hero',
    date: '2026年12月7日',
    title: '首页回归六大模块导览，基础课单独成栏',
    description:
      '首页首屏恢复为左侧六大模块、右侧偏振实验实拍图的布局，进入经典实验、前沿应用、计算模拟等空间更直接；基础课移到模块导览下方的独立栏目，集中介绍知识图谱工作台、交互光路沙盘与研究课题孵化，可一键进入。',
    href: '/',
  },
  {
    id: '2026-12-04-home-polarization-theater',
    date: '2026年12月4日',
    title: '首页焕新：可交互的偏振剧场主视觉',
    description:
      '访客首页改为沉浸式偏振光学剧场，可在“检偏镜透视”“正交偏振”“自然光”三种视角间切换：移动指针即可在玻璃应力纹理上拖动检偏镜，观察干涉色与暗场变化。基础课学习台顶部同时新增“返回首页”快捷入口，返回站内其他页面更直接。',
    href: '/',
  },
];

interface WebsiteUpdatesDropdownProps {
  className?: string;
}

export function WebsiteUpdatesDropdown({ className }: WebsiteUpdatesDropdownProps) {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [lastSeenId, setLastSeenId] = useState(() => getStorageItem(LAST_SEEN_STORAGE_KEY));
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const updates = WEBSITE_UPDATES.slice(0, MAX_VISIBLE_UPDATES);
  const newestId = updates[0]?.id;
  const hasUnseen = Boolean(newestId) && lastSeenId !== newestId;

  // 打开时记录已看过的最新条目 / Mark the newest entry as seen when opening
  const handleToggle = () => {
    if (isOpen) {
      setIsOpen(false);
      return;
    }
    setIsOpen(true);
    if (newestId && newestId !== lastSeenId) {
      setStorageItem(LAST_SEEN_STORAGE_KEY, newestId);
      setLastSeenId(newestId);
    }
  };

  // 点击外部关闭 / Esc 关闭并把焦点还给按钮
  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
        buttonRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div className={cn('relative', className)} ref={containerRef}>
      <button
        ref={buttonRef}
        type="button"
        onClick={handleToggle}
        className={cn(
          'glass-button relative rounded-xl p-2',
          'text-[var(--text-secondary)] hover:text-[var(--accent-cyan)] hover:bg-[var(--bg-tertiary)]'
        )}
        title="网站更新"
        aria-label={hasUnseen ? '网站更新（有新内容）' : '网站更新'}
        aria-haspopup="true"
        aria-expanded={isOpen}
      >
        <Megaphone className="w-4 h-4" />
        {hasUnseen && (
          <span
            aria-hidden="true"
            className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-cyan-500"
          />
        )}
      </button>

      {isOpen && (
        <div
          role="region"
          aria-label="网站更新"
          className={cn(
            'fixed left-3 right-3 top-20 z-50 rounded-[1.5rem] py-2',
            'sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-80',
            'glass-panel-strong shadow-[0_24px_60px_-32px_rgba(2,10,22,0.56)]'
          )}
        >
          <div className="px-4 py-2 border-b border-[var(--paper-border)]">
            <h3 className="text-sm font-medium">网站更新</h3>
          </div>

          <div className="max-h-[70vh] overflow-y-auto">
            {updates.map((update) => {
              const body = (
                <>
                  <p className="text-xs text-[var(--paper-muted)]">{update.date}</p>
                  <p className="mt-0.5 flex items-center gap-1 text-sm font-medium">
                    <span className="flex-1">{update.title}</span>
                    {update.href && (
                      <ChevronRight className="w-4 h-4 flex-shrink-0 text-[var(--paper-muted)]" />
                    )}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--paper-muted)]">
                    {update.description}
                  </p>
                </>
              );

              const rowClass =
                'w-full px-4 py-3 text-left border-b border-[var(--paper-border)] last:border-b-0';

              return update.href ? (
                <button
                  key={update.id}
                  type="button"
                  onClick={() => {
                    navigate(update.href as string);
                    setIsOpen(false);
                  }}
                  className={cn(
                    rowClass,
                    'transition-colors hover:bg-[var(--glass-panel-soft)]'
                  )}
                >
                  {body}
                </button>
              ) : (
                <div key={update.id} className={rowClass}>
                  {body}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
