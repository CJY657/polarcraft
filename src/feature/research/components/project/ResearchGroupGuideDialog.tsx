/**
 * Research Group Guide Dialog
 * 研究小组指南 - prose sections by user level, leader duties, group operations
 * Visual accents only: DESIGN.md Clay palette (not card grid)
 */

import type { LucideIcon } from "lucide-react";
import {
  BookOpenText,
  ClipboardCheck,
  Crown,
  Eye,
  Flag,
  LogIn,
  Settings,
  Users,
  X,
} from "lucide-react";
import { Dialog } from "@/components/ui/dialog";

interface ResearchGroupGuideDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

interface GuideSection {
  id: string;
  icon: LucideIcon;
  title: string;
  paragraphs: string[];
  bullets?: string[];
}

const GUIDE_SECTIONS: GuideSection[] = [
  {
    id: "overview",
    icon: BookOpenText,
    title: "虚拟课题组是什么",
    paragraphs: [
      "在 PolariScope 的虚拟课题组里，你可以和同伴一起研究偏振光。你可以申请加入已有课题，也可以发起新课题、招募成员。课题主页展示研究目标和分工，供大家讨论进展、记录实验结果和查看同伴评审。",
      "本指南按访客、已登录用户、课题成员、组长和同伴评审者说明可执行的操作，并梳理课题组的完整运作方式。",
    ],
  },
  {
    id: "visitor",
    icon: Eye,
    title: "访客（未登录）",
    paragraphs: [
      "作为访客，你可以自由访问「公开课题」大厅，查看课题方向、议题角色、团队规模、招募状态和已公开的同伴评审记录。公开课题详情页同样提供只读访问，方便你在参与前判断研究方向是否匹配。",
      "访客无法申请加入、创建课题、提交同伴评审，也无法使用组内讨论或课题 AI 顾问。当你尝试进一步操作时，系统会引导你完成登录。",
    ],
    bullets: [
      "可自由浏览公开课题列表及详情",
      "支持关键词检索、招募与待评审筛选，并可调整排序",
      "可阅读公开评审，不可提交申请、评审或组内内容",
    ],
  },
  {
    id: "signed-in",
    icon: LogIn,
    title: "已登录用户（尚未加入课题）",
    paragraphs: [
      "登录后，你可以申请加入招募中的课题，也可发起「新建课题」。免审核的课题可直接加入；需要审核时，提交申请后由组长处理。",
      "你还可以从探索页识别「待评审」课题。如果你不是该课题的成员，可进入详情页提交同伴评审；其他组内功能仍会在成为成员后开放。",
    ],
    bullets: [
      "可申请加入招募中的课题，或自主发起新课题",
      "可在「我的课题」中统一管理已加入或创建的项目",
      "可评审待评审的公开课题，但不能评审自己所在的课题",
    ],
  },
  {
    id: "reviewer",
    icon: ClipboardCheck,
    title: "同伴评审者（课题组外）",
    paragraphs: [
      "登录后，打开一个你未加入的「待评审」公开课题，在「实验结果与课题产出」下方找到「同伴评审」。根据评审标准选择「建议通过」或「建议修改」，并写下具体意见。",
      "在「待评审」阶段，你可以修改或删除自己的评审。课题展示后，评审记录将公开保留。撰写意见时，可以说明哪些数据支持结论、哪些地方还需要验证，并提出改进建议。",
    ],
    bullets: [
      "仅可评审处于「待评审」阶段的公开课题",
      "至少收到 2 份同伴评审后，组长才能将课题推进至「已展示」",
      "访客可查看评审区，登录且为课题组外用户时才可提交",
    ],
  },
  {
    id: "member",
    icon: Users,
    title: "课题成员",
    paragraphs: [
      "加入后，你可以在「议题概览」查看研究问题、假设和实验方案，在「组内讨论」交流进展，在「实验结果与课题产出」记录实验数据、分享图像和报告。课题 AI 顾问可以帮你梳理思路，研究结论由课题组共同确认。",
      "「议题角色」表示你在组内的分工。你可以和组长商量具体任务，也可以随时退出课题组。",
    ],
    bullets: [
      "可参与组内讨论、记录实验结果、向课题 AI 顾问提问",
      "可基于所分配的议题角色，独立推进实验与数据记录",
      "可查看本课题收到的同伴评审，但不能评审自己的课题",
      "不可修改核心协作设置、审批人员申请或删除课题",
    ],
  },
  {
    id: "leader",
    icon: Crown,
    title: "组长职责与权限",
    paragraphs: [
      "发起课题后，你会自动成为组长。你需要和成员一起明确研究问题、商定分工，并根据研究需要招募新成员。",
      "组长可以编辑课题信息和封面，设置公开范围、入组审核方式和人数上限，处理加入申请并管理成员。进入「待评审」前，请写清评审标准。收到意见后，和成员讨论如何修改、何时展示。",
    ],
    bullets: [
      "统筹课题描述、核心问题、角色设定与封面展示",
      "制定招募规则，审批入组申请，统筹团队分工",
      "把控课题阶段（如：招募中 → 组队中 → 进行中 → 待评审 → 展示等）",
      "写清评审标准，响应组外意见，并在评审数量达标后推进展示",
    ],
  },
  {
    id: "operations",
    icon: Settings,
    title: "课题组如何运作",
    paragraphs: [
      "组队时，先商量谁负责实验、记录和分析，还需要哪些人加入。开始研究后，在「组内讨论」交流问题和假设，在「实验结果与课题产出」保存原始数据和实验记录，方便大家核对结果。",
      "课题状态会随着研究深入而演进：草稿、招募中、组队中、进行中、待评审、已展示、接力开放与已归档。「待评审」阶段由组外、已登录用户提交意见；至少收到 2 份评审后，组长才能将课题推进至「已展示」。",
      "若当前公开课题均不匹配，鼓励你随时新建课题；若某课题已结束招募，则暂停接收外部申请，但组内成员的协作不受影响（具体以课题的实时设置与状态为准）。",
    ],
    bullets: [
      "发现与匹配：浏览公开课题 → 研读议题角色与计划 → 申请加入或独立新建",
      "组队与分工：组长梳理角色缺口 → 审批接纳新成员 → 明确初始研究步骤",
      "组内协作：讨论实验方案 → 记录实验数据 → 分析实验结果",
      "评审与展示：组长推进待评审 → 组外同学提交意见 → 团队修改并进入展示或接力",
    ],
  },
  {
    id: "lifecycle",
    icon: Flag,
    title: "状态与协作提醒",
    paragraphs: [
      "课题阶段可以帮助成员了解当前的任务。「招募中」聚焦角色缺口，「组队中」明确分工，「进行中」推进实验与论证，「待评审」引入组外反馈，「已展示」公开成果，「接力开放」允许后来者继续拓展，「已归档」则保留一段完整研究记录。",
      "进入下一阶段前，请核对研究目标和分工，补齐实验数据，并确认还有哪些评审意见需要回应。",
    ],
  },
];

export function ResearchGroupGuideDialog({ isOpen, onClose }: ResearchGroupGuideDialogProps) {
  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      className="max-w-2xl overflow-hidden border-0 bg-transparent shadow-none"
      containerClassName="items-end sm:items-center"
    >
      <div
        className="relative flex max-h-[min(92vh,44rem)] w-full flex-col overflow-hidden rounded-2xl border border-[var(--research-edge)] bg-[var(--research-surface)] shadow-[0_24px_48px_-24px_rgba(10,10,10,0.35)]"
        role="document"
        aria-labelledby="research-group-guide-title"
      >
        <div className="flex flex-none items-start justify-between gap-4 border-b border-[var(--research-line)] bg-[var(--research-head)] px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <div>
              <h2
                id="research-group-guide-title"
                className="text-xl font-semibold text-[var(--paper-foreground)] sm:text-2xl"
                style={{ fontFamily: "var(--font-ui-display)" }}
              >
                研究小组指南
              </h2>
              <p className="mt-1 text-sm leading-6 text-[var(--research-muted)]">
                从发现、加入、协作到同伴评审，了解每个角色如何参与
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--research-line)] bg-[var(--research-surface)] text-[var(--paper-foreground)] transition-colors hover:bg-[var(--research-chip)]"
            aria-label="关闭研究小组指南"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          <div className="space-y-8">
            {GUIDE_SECTIONS.map((section) => {
              const Icon = section.icon;
              return (
                <section
                  key={section.id}
                  aria-labelledby={`guide-section-${section.id}`}
                  className="border-b border-[var(--research-line)] pb-8 last:border-b-0 last:pb-0"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--research-line)] bg-[var(--research-head)] text-[var(--paper-foreground)]">
                      <Icon className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                    </div>
                    <h3
                      id={`guide-section-${section.id}`}
                      className="min-w-0 text-lg font-semibold text-[var(--paper-foreground)]"
                      style={{ fontFamily: "var(--font-ui-display)" }}
                    >
                      {section.title}
                    </h3>
                  </div>

                  <div className="mt-4 space-y-3 pl-0 sm:pl-12">
                    {section.paragraphs.map((paragraph) => (
                      <p key={paragraph} className="text-base leading-7 text-[var(--paper-foreground)]">
                        {paragraph}
                      </p>
                    ))}

                    {section.bullets && section.bullets.length > 0 && (
                      <ul className="space-y-2 border-l-2 border-[var(--research-line)] pl-4">
                        {section.bullets.map((item) => (
                          <li key={item} className="text-base leading-7 text-[var(--paper-foreground)]">
                            {item}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        </div>

        <div className="flex flex-none flex-col gap-3 border-t border-[var(--research-line)] bg-[var(--research-head)] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="text-sm leading-6 text-[var(--research-muted)]">
            先确认你要浏览、加入、评审还是发起课题，再从公开课题开始
          </p>
          <button type="button" onClick={onClose} className="research-button research-button-primary self-start rounded-lg px-5 py-2.5 text-base font-medium sm:self-auto">
            我已了解
          </button>
        </div>
      </div>
    </Dialog>
  );
}
