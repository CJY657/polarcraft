import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import { ChevronDown, ImagePlus, Loader2, LogIn, X } from "lucide-react";
import { useTranslation } from "react-i18next";

import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { DiscussionImageLightbox } from "@/components/discussion/DiscussionImageLightbox";
import {
  buildCommentTree,
  buildParentCommentLookup,
  countReplies,
  expandCommentAncestors,
} from "@/components/discussion/commentTree";
import {
  buildDraftAttachments,
  createFileListFromArray,
  revokeDraftPreviewUrls,
  type DraftAttachmentType,
} from "@/components/discussion/draftAttachments";
import { useAuth } from "@/contexts/AuthContext";
import { courseApi, type CourseDiscussionComment } from "@/lib/course.service";
import { formatUserIdentity, getUserIdentityInitial } from "@/lib/identity";
import { useAuthDialogStore } from "@/stores/authDialogStore";
import { cn } from "@/utils/classNames";

interface DiscussionResourceQuestion {
  id: string;
  title: string;
}

interface ExperimentDiscussionSectionProps {
  courseId: string;
  courseTitle: string;
  theme: "dark" | "light";
  questionResource?: DiscussionResourceQuestion | null;
  questionSignal?: number;
  onResourceClick?: (resourceId: string) => void;
}

interface DiscussionTreeComment extends CourseDiscussionComment {
  replies: DiscussionTreeComment[];
}

interface DraftImage {
  id: string;
  file: File;
  previewUrl: string;
}

const COURSE_COMMENT_ACCESSORS = {
  idOf: (comment: CourseDiscussionComment) => comment.id,
  parentIdOf: (comment: CourseDiscussionComment) => comment.parentCommentId,
  createdAtOf: (comment: CourseDiscussionComment) => comment.createdAt,
};
const IMAGE_ONLY_ATTACHMENT_TYPES: DraftAttachmentType[] = ["image"];

const MAX_COMMENT_LENGTH = 2000;
const MAX_COMMENT_IMAGES = 6;

const FOCUS_RING_CLASS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-exp-ink";
const TEXT_ACTION_CLASS = `inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-2 text-[13px] font-medium text-exp-body transition-colors duration-150 ease-exp hover:bg-exp-ink/5 hover:text-exp-ink disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent ${FOCUS_RING_CLASS}`;
const PRIMARY_BUTTON_CLASS = `inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg bg-exp-ink px-3 text-[13px] font-semibold text-exp-on-ink transition-opacity duration-150 ease-exp hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS_RING_CLASS}`;
const INLINE_ACTION_CLASS = `inline-flex items-center gap-1 rounded text-xs font-medium text-exp-muted transition-colors duration-150 ease-exp ${FOCUS_RING_CLASS}`;
const ZH_COMMENT_TIME_FORMATTER = new Intl.DateTimeFormat("zh-CN", {
  year: "numeric",
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});
const EN_COMMENT_TIME_FORMATTER = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

function formatCommentTime(value: string, locale: string): string {
  const formatter = locale === "zh-CN" ? ZH_COMMENT_TIME_FORMATTER : EN_COMMENT_TIME_FORMATTER;
  return formatter.format(new Date(value));
}

function buildImageSelectionMessage(
  invalidCount: number,
  overflowCount: number,
  isZh: boolean,
): string | null {
  const messages: string[] = [];

  if (invalidCount > 0) {
    messages.push(
      isZh
        ? "只支持 JPG、PNG、GIF、WebP 图片"
        : "Only JPG, PNG, GIF, and WebP images are supported",
    );
  }

  if (overflowCount > 0) {
    messages.push(
      isZh
        ? `单条评论最多添加 ${MAX_COMMENT_IMAGES} 张图片`
        : `A comment can include at most ${MAX_COMMENT_IMAGES} images`,
    );
  }

  return messages.length > 0 ? messages.join(isZh ? "；" : "; ") : null;
}

function DraftImagePreviewList({
  images,
  onRemove,
  onPreview,
}: {
  images: DraftImage[];
  onRemove: (imageId: string) => void;
  onPreview: (image: DraftImage) => void;
}) {
  if (images.length === 0) {
    return null;
  }

  return (
    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
      {images.map((image) => (
        <div
          key={image.id}
          className="relative overflow-hidden rounded-lg border border-exp-line bg-exp-raised"
        >
          <button
            type="button"
            onClick={() => onPreview(image)}
            className={cn("block h-20 w-full", FOCUS_RING_CLASS)}
          >
            <img src={image.previewUrl} alt={image.file.name} className="h-full w-full object-cover" />
          </button>
          <button
            type="button"
            onClick={() => onRemove(image.id)}
            className="absolute right-1 top-1 inline-flex h-6 w-6 items-center justify-center rounded-full bg-black/70 text-white transition-colors duration-150 ease-exp hover:bg-black/85"
            aria-label="remove image"
          >
            <X className="h-4 w-4" />
          </button>
          <p className="truncate border-t border-exp-line px-2 py-1 text-xs text-exp-muted">
            {image.file.name}
          </p>
        </div>
      ))}
    </div>
  );
}

function CommentImageGrid({
  imageUrls,
  username,
  onPreview,
}: {
  imageUrls: string[];
  username: string;
  onPreview: (url: string, alt: string) => void;
}) {
  if (imageUrls.length === 0) {
    return null;
  }

  return (
    <div className="mt-3 grid max-w-md grid-cols-2 gap-2 sm:grid-cols-3">
      {imageUrls.map((url, index) => (
        <button
          key={`${url}-${index}`}
          type="button"
          onClick={() => onPreview(url, `${username || "user"} image ${index + 1}`)}
          className={cn(
            "overflow-hidden rounded-lg border border-exp-line bg-exp-raised transition-colors duration-150 ease-exp hover:border-exp-line-strong",
            FOCUS_RING_CLASS,
          )}
        >
          <img
            src={url}
            alt={`${username || "user"} image ${index + 1}`}
            loading="lazy"
            className="h-24 w-full object-cover"
          />
        </button>
      ))}
    </div>
  );
}

export function ExperimentDiscussionSection({
  courseId,
  theme,
  questionResource = null,
  questionSignal = 0,
  onResourceClick,
}: ExperimentDiscussionSectionProps) {
  const { i18n } = useTranslation();
  const { user } = useAuth();
  const openDialog = useAuthDialogStore((state) => state.openDialog);
  const isZh = i18n.language.startsWith("zh");
  const locale = isZh ? "zh-CN" : "en-US";

  const [comments, setComments] = useState<CourseDiscussionComment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [newComment, setNewComment] = useState("");
  const [newCommentImages, setNewCommentImages] = useState<DraftImage[]>([]);
  const [questionTarget, setQuestionTarget] = useState<DiscussionResourceQuestion | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [replyTargetId, setReplyTargetId] = useState<string | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [replyImages, setReplyImages] = useState<Record<string, DraftImage[]>>({});
  const [replyError, setReplyError] = useState<string | null>(null);
  const [submittingReplyToId, setSubmittingReplyToId] = useState<string | null>(null);

  const [deletingCommentId, setDeletingCommentId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [expandedCommentIds, setExpandedCommentIds] = useState<Record<string, boolean>>({});
  const [lightboxImage, setLightboxImage] = useState<{ url: string; alt: string } | null>(null);

  // 拖拽状态
  const [isDraggingNewComment, setIsDraggingNewComment] = useState(false);
  const [isDraggingReply, setIsDraggingReply] = useState<Record<string, boolean>>({});

  const newCommentImagesRef = useRef<DraftImage[]>([]);
  const replyImagesRef = useRef<Record<string, DraftImage[]>>({});
  const newCommentFileInputRef = useRef<HTMLInputElement | null>(null);
  const replyFileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const canParticipate = Boolean(user);
  const { commentTree, parentCommentLookup } = useMemo(() => ({
    commentTree: buildCommentTree(comments, COURSE_COMMENT_ACCESSORS),
    parentCommentLookup: buildParentCommentLookup(comments, COURSE_COMMENT_ACCESSORS),
  }), [comments]);

  useEffect(() => {
    newCommentImagesRef.current = newCommentImages;
  }, [newCommentImages]);

  useEffect(() => {
    replyImagesRef.current = replyImages;
  }, [replyImages]);

  useEffect(() => {
    return () => {
      revokeDraftPreviewUrls(newCommentImagesRef.current);
      Object.values(replyImagesRef.current).forEach((images) => revokeDraftPreviewUrls(images));
    };
  }, []);

  useEffect(() => {
    if (!questionResource) {
      return;
    }

    setQuestionTarget(questionResource);
    setSubmitError(null);
    setReplyTargetId(null);
    setReplyError(null);
  }, [questionSignal, questionResource?.id, questionResource?.title, questionResource]);

  async function loadComments() {
    try {
      setIsLoading(true);
      setLoadError(null);
      const data = await courseApi.getPublicDiscussionComments(courseId);
      setComments(data);
    } catch (error) {
      setLoadError(
        error instanceof Error
          ? error.message
          : isZh
            ? "加载讨论失败"
            : "Failed to load discussion",
      );
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    setReplyTargetId(null);
    setReplyDrafts({});
    setReplyError(null);
    setDeleteError(null);
    setExpandedCommentIds({});
    setLightboxImage(null);
    setQuestionTarget(questionResource);
    setNewComment("");
    setSubmitError(null);
    setNewCommentImages((current) => {
      revokeDraftPreviewUrls(current);
      return [];
    });
    setReplyImages((current) => {
      Object.values(current).forEach((images) => revokeDraftPreviewUrls(images));
      return {};
    });
    void loadComments();
  }, [courseId]);

  function getResourceLabel(comment: CourseDiscussionComment): string | null {
    if (!comment.resourceTitle) {
      return null;
    }

    if (isZh) {
      return comment.resourceTitle["zh-CN"] ?? comment.resourceTitle["en-US"] ?? null;
    }

    return comment.resourceTitle["en-US"] ?? comment.resourceTitle["zh-CN"] ?? null;
  }

  async function uploadDraftImages(images: DraftImage[]): Promise<string[]> {
    const uploadedUrls: string[] = [];

    for (const image of images) {
      const result = await courseApi.uploadDiscussionImage(courseId, image.file);
      uploadedUrls.push(result.url);
    }

    return uploadedUrls;
  }

  function clearNewCommentComposer() {
    setNewComment("");
    setSubmitError(null);
    setNewCommentImages((current) => {
      revokeDraftPreviewUrls(current);
      return [];
    });
  }

  function clearReplyDraft(commentId: string) {
    setReplyDrafts((current) => ({ ...current, [commentId]: "" }));
    setReplyError(null);
    setReplyImages((current) => {
      const existing = current[commentId] ?? [];
      revokeDraftPreviewUrls(existing);
      const next = { ...current };
      delete next[commentId];
      return next;
    });
  }

  function handleNewCommentImageSelection(event: ChangeEvent<HTMLInputElement>) {
    const {
      acceptedAttachments: acceptedImages,
      invalidCount,
      imageOverflowCount: overflowCount,
    } = buildDraftAttachments(event.target.files, {
      allowedTypes: IMAGE_ONLY_ATTACHMENT_TYPES,
      remainingImageSlots: MAX_COMMENT_IMAGES - newCommentImages.length,
    });

    if (acceptedImages.length > 0) {
      setNewCommentImages((current) => [...current, ...acceptedImages]);
    }

    const nextMessage = buildImageSelectionMessage(invalidCount, overflowCount, isZh);
    setSubmitError(nextMessage);
    event.target.value = "";
  }

  function handleReplyImageSelection(commentId: string, event: ChangeEvent<HTMLInputElement>) {
    const currentImages = replyImages[commentId] ?? [];
    const {
      acceptedAttachments: acceptedImages,
      invalidCount,
      imageOverflowCount: overflowCount,
    } = buildDraftAttachments(event.target.files, {
      allowedTypes: IMAGE_ONLY_ATTACHMENT_TYPES,
      remainingImageSlots: MAX_COMMENT_IMAGES - currentImages.length,
    });

    if (acceptedImages.length > 0) {
      setReplyImages((current) => ({
        ...current,
        [commentId]: [...(current[commentId] ?? []), ...acceptedImages],
      }));
    }

    const nextMessage = buildImageSelectionMessage(invalidCount, overflowCount, isZh);
    setReplyError(nextMessage);
    event.target.value = "";
  }

  function handleRemoveNewCommentImage(imageId: string) {
    setNewCommentImages((current) => {
      const imageToRemove = current.find((image) => image.id === imageId);
      if (imageToRemove) {
        URL.revokeObjectURL(imageToRemove.previewUrl);
      }
      return current.filter((image) => image.id !== imageId);
    });
  }

  function handleRemoveReplyImage(commentId: string, imageId: string) {
    setReplyImages((current) => {
      const existingImages = current[commentId] ?? [];
      const imageToRemove = existingImages.find((image) => image.id === imageId);
      if (imageToRemove) {
        URL.revokeObjectURL(imageToRemove.previewUrl);
      }

      const nextImages = existingImages.filter((image) => image.id !== imageId);
      if (nextImages.length === 0) {
        const next = { ...current };
        delete next[commentId];
        return next;
      }

      return {
        ...current,
        [commentId]: nextImages,
      };
    });
  }

  // 处理拖拽图片 - 新评论
  function handleNewCommentDrop(event: React.DragEvent<HTMLElement>) {
    event.preventDefault();
    event.stopPropagation();
    setIsDraggingNewComment(false);

    const files = event.dataTransfer?.files;
    if (!files || files.length === 0) return;

    const {
      acceptedAttachments: acceptedImages,
      invalidCount,
      imageOverflowCount: overflowCount,
    } = buildDraftAttachments(files, {
      allowedTypes: IMAGE_ONLY_ATTACHMENT_TYPES,
      remainingImageSlots: MAX_COMMENT_IMAGES - newCommentImages.length,
    });

    if (acceptedImages.length > 0) {
      setNewCommentImages((current) => [...current, ...acceptedImages]);
    }

    const nextMessage = buildImageSelectionMessage(invalidCount, overflowCount, isZh);
    setSubmitError(nextMessage);
  }

  // 处理拖拽图片 - 回复
  function handleReplyDrop(commentId: string, event: React.DragEvent<HTMLElement>) {
    event.preventDefault();
    event.stopPropagation();
    setIsDraggingReply((current) => ({ ...current, [commentId]: false }));

    const files = event.dataTransfer?.files;
    if (!files || files.length === 0) return;

    const currentImages = replyImages[commentId] ?? [];
    const {
      acceptedAttachments: acceptedImages,
      invalidCount,
      imageOverflowCount: overflowCount,
    } = buildDraftAttachments(files, {
      allowedTypes: IMAGE_ONLY_ATTACHMENT_TYPES,
      remainingImageSlots: MAX_COMMENT_IMAGES - currentImages.length,
    });

    if (acceptedImages.length > 0) {
      setReplyImages((current) => ({
        ...current,
        [commentId]: [...(current[commentId] ?? []), ...acceptedImages],
      }));
    }

    const nextMessage = buildImageSelectionMessage(invalidCount, overflowCount, isZh);
    setReplyError(nextMessage);
  }

  // 处理粘贴图片 - 新评论
  function handleNewCommentPaste(event: React.ClipboardEvent<HTMLTextAreaElement>) {
    const items = event.clipboardData?.items;
    if (!items) return;

    const imageFiles: File[] = [];
    for (const item of items) {
      if (item.type.startsWith("image/")) {
        const file = item.getAsFile();
        if (file) {
          imageFiles.push(file);
        }
      }
    }

    if (imageFiles.length === 0) return;

    // 阻止默认粘贴行为（避免图片数据被粘贴为文本）
    event.preventDefault();

    const fileList = createFileListFromArray(imageFiles);
    const {
      acceptedAttachments: acceptedImages,
      invalidCount,
      imageOverflowCount: overflowCount,
    } = buildDraftAttachments(fileList, {
      allowedTypes: IMAGE_ONLY_ATTACHMENT_TYPES,
      remainingImageSlots: MAX_COMMENT_IMAGES - newCommentImages.length,
    });

    if (acceptedImages.length > 0) {
      setNewCommentImages((current) => [...current, ...acceptedImages]);
    }

    const nextMessage = buildImageSelectionMessage(invalidCount, overflowCount, isZh);
    setSubmitError(nextMessage);
  }

  // 处理粘贴图片 - 回复
  function handleReplyPaste(commentId: string, event: React.ClipboardEvent<HTMLTextAreaElement>) {
    const items = event.clipboardData?.items;
    if (!items) return;

    const imageFiles: File[] = [];
    for (const item of items) {
      if (item.type.startsWith("image/")) {
        const file = item.getAsFile();
        if (file) {
          imageFiles.push(file);
        }
      }
    }

    if (imageFiles.length === 0) return;

    // 阻止默认粘贴行为
    event.preventDefault();

    const currentImages = replyImages[commentId] ?? [];
    const fileList = createFileListFromArray(imageFiles);
    const {
      acceptedAttachments: acceptedImages,
      invalidCount,
      imageOverflowCount: overflowCount,
    } = buildDraftAttachments(fileList, {
      allowedTypes: IMAGE_ONLY_ATTACHMENT_TYPES,
      remainingImageSlots: MAX_COMMENT_IMAGES - currentImages.length,
    });

    if (acceptedImages.length > 0) {
      setReplyImages((current) => ({
        ...current,
        [commentId]: [...(current[commentId] ?? []), ...acceptedImages],
      }));
    }

    const nextMessage = buildImageSelectionMessage(invalidCount, overflowCount, isZh);
    setReplyError(nextMessage);
  }

  async function handleSubmitComment() {
    if (!canParticipate) {
      openDialog("login");
      return;
    }

    const content = newComment.trim();
    if (!content && newCommentImages.length === 0) {
      setSubmitError(
        isZh ? "请输入留言内容或至少添加一张图片" : "Please enter text or attach at least one image",
      );
      return;
    }

    try {
      setIsSubmitting(true);
      setSubmitError(null);
      const imageUrls = await uploadDraftImages(newCommentImages);
      await courseApi.addDiscussionComment(courseId, {
        content,
        imageUrls,
        resourceId: questionTarget?.id,
      });
      clearNewCommentComposer();
      setQuestionTarget(null);
      await loadComments();
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : isZh ? "发布留言失败" : "Failed to post comment",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleSubmitReply(parentCommentId: string) {
    if (!canParticipate) {
      openDialog("login");
      return;
    }

    const content = (replyDrafts[parentCommentId] ?? "").trim();
    const currentReplyImages = replyImages[parentCommentId] ?? [];

    if (!content && currentReplyImages.length === 0) {
      setReplyError(
        isZh ? "请输入回复内容或至少添加一张图片" : "Please enter a reply or attach at least one image",
      );
      return;
    }

    try {
      setSubmittingReplyToId(parentCommentId);
      setReplyError(null);
      const imageUrls = await uploadDraftImages(currentReplyImages);
      await courseApi.addDiscussionComment(courseId, {
        content,
        parentCommentId,
        imageUrls,
      });
      clearReplyDraft(parentCommentId);
      setReplyTargetId(null);
      setExpandedCommentIds((current) => ({
        ...current,
        ...expandCommentAncestors(parentCommentId, parentCommentLookup),
      }));
      await loadComments();
    } catch (error) {
      setReplyError(error instanceof Error ? error.message : isZh ? "回复失败" : "Failed to reply");
    } finally {
      setSubmittingReplyToId(null);
    }
  }

  async function handleDeleteComment(commentId: string) {
    try {
      setDeletingCommentId(commentId);
      setDeleteError(null);
      await courseApi.deleteDiscussionComment(commentId);
      await loadComments();
    } catch (error) {
      setDeleteError(
        error instanceof Error
          ? error.message
          : isZh
            ? "删除留言失败，请稍后再试"
            : "Failed to delete comment",
      );
    } finally {
      setDeletingCommentId(null);
    }
  }

  function canDeleteComment(comment: CourseDiscussionComment): boolean {
    if (comment.isDeleted || !user) {
      return false;
    }

    return comment.userId === user.id || user.role === "admin";
  }

  function renderComment(comment: DiscussionTreeComment, depth = 0) {
    const isReplying = replyTargetId === comment.id;
    const replyDraft = replyDrafts[comment.id] ?? "";
    const attachedReplyImages = replyImages[comment.id] ?? [];
    const hasReplies = comment.replies.length > 0;
    const totalReplyCount = countReplies(comment);
    const isRepliesExpanded = expandedCommentIds[comment.id] ?? depth > 0;
    const displayUsername = formatUserIdentity(comment, isZh ? "未命名用户" : "Unknown user");
    const resourceLabel = getResourceLabel(comment);

    return (
      <div
        key={comment.id}
        className={
          depth === 0
            ? "border-t border-exp-line py-5 first:border-t-0 first:pt-0"
            : "border-l border-exp-line pl-4"
        }
      >
        <div className="flex items-start gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-exp-raised text-xs font-semibold text-exp-ink">
            {getUserIdentityInitial(comment)}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex min-h-8 flex-wrap items-center gap-x-2 gap-y-1">
              <span className="text-sm font-semibold text-exp-ink">{displayUsername}</span>
              {comment.userId === user?.id && (
                <span className="rounded bg-exp-raised px-1.5 text-[11px] leading-5 text-exp-muted">
                  {isZh ? "你" : "You"}
                </span>
              )}
              <span className="text-xs tabular-nums text-exp-muted">
                {formatCommentTime(comment.createdAt, locale)}
              </span>
              {resourceLabel && !comment.isDeleted && (
                <button
                  type="button"
                  onClick={() => {
                    if (comment.resourceId && onResourceClick) {
                      onResourceClick(comment.resourceId);
                    }
                  }}
                  className={cn(
                    "inline-flex h-6 min-w-0 max-w-full items-center rounded-md bg-exp-raised px-2 text-xs text-exp-body transition-colors duration-150 ease-exp",
                    onResourceClick && comment.resourceId
                      ? "hover:bg-exp-ink/10 hover:text-exp-ink"
                      : "cursor-default",
                    FOCUS_RING_CLASS,
                  )}
                  disabled={!onResourceClick || !comment.resourceId}
                >
                  <span className="truncate">
                    {isZh ? "资源：" : "Resource: "}
                    {resourceLabel}
                  </span>
                </button>
              )}
            </div>

            <div className="text-sm leading-6 text-exp-body">
              {comment.isDeleted ? (
                <p className="text-exp-muted">
                  {isZh ? "这条留言已删除" : "This comment has been deleted"}
                </p>
              ) : (
                <>
                  {comment.content.trim() ? (
                    <p className="whitespace-pre-wrap break-words">{comment.content}</p>
                  ) : comment.imageUrls.length > 0 ? (
                    <p className="text-exp-muted">
                      {isZh ? `发送了 ${comment.imageUrls.length} 张图片` : `Posted ${comment.imageUrls.length} images`}
                    </p>
                  ) : null}
                  <CommentImageGrid
                    imageUrls={comment.imageUrls}
                    username={displayUsername}
                    onPreview={(url, alt) => setLightboxImage({ url, alt })}
                  />
                </>
              )}
            </div>

            {(canParticipate && !comment.isDeleted) || canDeleteComment(comment) || hasReplies ? (
              <div className="mt-2 flex flex-wrap items-center gap-4">
                {canParticipate && !comment.isDeleted && (
                  <button
                    type="button"
                    onClick={() => {
                      setExpandedCommentIds((current) => ({
                        ...current,
                        ...expandCommentAncestors(comment.id, parentCommentLookup),
                      }));
                      setReplyTargetId((current) => (current === comment.id ? null : comment.id));
                      setReplyError(null);
                      setDeleteError(null);
                    }}
                    aria-expanded={isReplying}
                    className={cn(INLINE_ACTION_CLASS, "hover:text-exp-ink")}
                  >
                    {isZh ? "回复" : "Reply"}
                  </button>
                )}

                {canDeleteComment(comment) && (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(comment.id)}
                    disabled={deletingCommentId === comment.id}
                    className={cn(
                      INLINE_ACTION_CLASS,
                      "hover:text-exp-danger disabled:cursor-not-allowed disabled:opacity-50",
                    )}
                  >
                    {deletingCommentId === comment.id && <Loader2 className="h-4 w-4 animate-spin" />}
                    {isZh ? "删除" : "Delete"}
                  </button>
                )}

                {hasReplies && (
                  <button
                    type="button"
                    onClick={() => {
                      setExpandedCommentIds((current) => ({
                        ...current,
                        [comment.id]: !(current[comment.id] ?? depth > 0),
                      }));
                    }}
                    aria-expanded={isRepliesExpanded}
                    className={cn(INLINE_ACTION_CLASS, "hover:text-exp-ink")}
                  >
                    {isRepliesExpanded
                      ? isZh
                        ? `收起 ${totalReplyCount} 条回复`
                        : `Collapse ${totalReplyCount} replies`
                      : isZh
                        ? `展开 ${totalReplyCount} 条回复`
                        : `Expand ${totalReplyCount} replies`}
                    <ChevronDown
                      className={cn(
                        "h-4 w-4 transition-transform duration-150 ease-exp",
                        isRepliesExpanded && "rotate-180",
                      )}
                    />
                  </button>
                )}
              </div>
            ) : null}

            {isReplying && canParticipate && (
              <>
                <div
                  className={cn(
                    "relative mt-3 rounded-xl border bg-exp-sheet transition-colors duration-150 ease-exp focus-within:border-exp-line-strong",
                    isDraggingReply[comment.id] ? "border-exp-ink/40" : "border-exp-line",
                  )}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                  }}
                  onDragEnter={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setIsDraggingReply((current) => ({ ...current, [comment.id]: true }));
                  }}
                  onDragLeave={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                      setIsDraggingReply((current) => ({ ...current, [comment.id]: false }));
                    }
                  }}
                  onDrop={(e) => handleReplyDrop(comment.id, e)}
                >
                  <textarea
                    value={replyDraft}
                    onChange={(event) => {
                      const value = event.target.value;
                      setReplyDrafts((current) => ({ ...current, [comment.id]: value }));
                    }}
                    onPaste={(e) => handleReplyPaste(comment.id, e)}
                    rows={2}
                    maxLength={MAX_COMMENT_LENGTH}
                    placeholder={isZh ? `回复 ${displayUsername}` : `Reply to ${displayUsername}`}
                    className="block w-full resize-y bg-transparent px-3 pb-2 pt-3 text-sm leading-6 text-exp-ink outline-none placeholder:text-exp-muted"
                  />

                  {attachedReplyImages.length > 0 && (
                    <div className="px-3 pb-3">
                      <DraftImagePreviewList
                        images={attachedReplyImages}
                        onRemove={(imageId) => handleRemoveReplyImage(comment.id, imageId)}
                        onPreview={(image) =>
                          setLightboxImage({ url: image.previewUrl, alt: image.file.name })
                        }
                      />
                    </div>
                  )}

                  <input
                    ref={(node) => {
                      replyFileInputRefs.current[comment.id] = node;
                    }}
                    type="file"
                    accept="image/jpeg,image/png,image/gif,image/webp"
                    multiple
                    className="hidden"
                    onChange={(event) => handleReplyImageSelection(comment.id, event)}
                  />

                  <div className="flex items-center justify-between gap-2 border-t border-exp-line p-2">
                    <button
                      type="button"
                      onClick={() => replyFileInputRefs.current[comment.id]?.click()}
                      disabled={
                        attachedReplyImages.length >= MAX_COMMENT_IMAGES ||
                        submittingReplyToId === comment.id
                      }
                      className={TEXT_ACTION_CLASS}
                    >
                      <ImagePlus className="h-4 w-4" />
                      {isZh ? "添加图片" : "Add image"}
                      {attachedReplyImages.length > 0 && (
                        <span className="font-mono text-xs tabular-nums text-exp-muted">
                          {attachedReplyImages.length}/{MAX_COMMENT_IMAGES}
                        </span>
                      )}
                    </button>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setReplyTargetId(null);
                          setReplyError(null);
                        }}
                        className={TEXT_ACTION_CLASS}
                      >
                        {isZh ? "取消" : "Cancel"}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleSubmitReply(comment.id)}
                        disabled={submittingReplyToId === comment.id}
                        className={PRIMARY_BUTTON_CLASS}
                      >
                        {submittingReplyToId === comment.id && (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        )}
                        {isZh ? "发布" : "Post"}
                      </button>
                    </div>
                  </div>

                  {isDraggingReply[comment.id] && (
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-xl bg-exp-sheet/90 text-sm text-exp-ink">
                      {isZh ? "松开鼠标上传图片" : "Drop to upload images"}
                    </div>
                  )}
                </div>
                {replyError && <p className="mt-2 text-xs text-exp-danger">{replyError}</p>}
              </>
            )}

            {hasReplies && isRepliesExpanded && (
              <div className="mt-4 space-y-4">
                {comment.replies.map((reply) => renderComment(reply, depth + 1))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <section>
        <div className="flex items-baseline gap-2">
          <h2 className="text-base font-semibold text-exp-ink">{isZh ? "实验讨论" : "Discussion"}</h2>
          <span className="text-xs text-exp-muted">
            <span className="font-mono tabular-nums">{comments.length}</span>
            {isZh ? " 条留言" : " comments"}
          </span>
        </div>
        <p className="mt-1 text-sm text-exp-muted">
          {isZh ? "围绕课件和资源直接讨论" : "Discuss the deck and resources in context"}
        </p>

        <div
          className={cn(
            "relative mt-4 rounded-xl border bg-exp-sheet transition-colors duration-150 ease-exp focus-within:border-exp-line-strong",
            isDraggingNewComment ? "border-exp-ink/40" : "border-exp-line",
          )}
          onDragOver={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
          onDragEnter={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setIsDraggingNewComment(true);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            e.stopPropagation();
            // 只有当离开整个区域时才取消
            if (!e.currentTarget.contains(e.relatedTarget as Node)) {
              setIsDraggingNewComment(false);
            }
          }}
          onDrop={handleNewCommentDrop}
        >
          {questionTarget && (
            <div className="flex h-10 items-center justify-between gap-2 border-b border-exp-line pl-4 pr-2 text-xs text-exp-muted">
              <span className="truncate">
                {isZh ? "正在对资源提问：" : "Asking about resource: "}
                <span className="text-exp-ink">{questionTarget.title}</span>
              </span>
              <button
                type="button"
                onClick={() => setQuestionTarget(null)}
                className={cn(
                  "inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-exp-muted transition-colors duration-150 ease-exp hover:bg-exp-ink/5 hover:text-exp-ink",
                  FOCUS_RING_CLASS,
                )}
                aria-label="clear resource target"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          <textarea
            value={newComment}
            onChange={(event) => setNewComment(event.target.value)}
            onPaste={handleNewCommentPaste}
            rows={3}
            maxLength={MAX_COMMENT_LENGTH}
            disabled={!canParticipate || isSubmitting}
            placeholder={
              canParticipate
                ? isZh
                  ? "比如：干涉条纹为什么会随角度变化"
                  : "For example: why do the interference fringes shift with angle"
                : isZh
                  ? "登录后参与讨论"
                  : "Log in to join the discussion"
            }
            className={cn(
              "block w-full resize-y bg-transparent px-4 pb-2 pt-3 text-sm leading-6 text-exp-ink outline-none placeholder:text-exp-muted",
              !canParticipate && "cursor-not-allowed",
            )}
          />

          {newCommentImages.length > 0 && (
            <div className="px-4 pb-3">
              <DraftImagePreviewList
                images={newCommentImages}
                onRemove={handleRemoveNewCommentImage}
                onPreview={(image) => setLightboxImage({ url: image.previewUrl, alt: image.file.name })}
              />
            </div>
          )}

          <input
            ref={newCommentFileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/gif,image/webp"
            multiple
            className="hidden"
            onChange={handleNewCommentImageSelection}
          />

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-exp-line p-2">
            <div className="flex min-w-0 items-center gap-2">
              <button
                type="button"
                onClick={() => newCommentFileInputRef.current?.click()}
                disabled={
                  !canParticipate ||
                  isSubmitting ||
                  newCommentImages.length >= MAX_COMMENT_IMAGES
                }
                className={TEXT_ACTION_CLASS}
              >
                <ImagePlus className="h-4 w-4" />
                {isZh ? "添加图片" : "Add image"}
                {newCommentImages.length > 0 && (
                  <span className="font-mono text-xs tabular-nums text-exp-muted">
                    {newCommentImages.length}/{MAX_COMMENT_IMAGES}
                  </span>
                )}
              </button>
              <span className="hidden truncate text-xs text-exp-muted sm:inline">
                {isZh
                  ? `可拖入或粘贴图片，最多 ${MAX_COMMENT_IMAGES} 张`
                  : `Drag or paste up to ${MAX_COMMENT_IMAGES} images`}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <span className="font-mono text-xs tabular-nums text-exp-muted">
                {newComment.length}/{MAX_COMMENT_LENGTH}
              </span>
              {canParticipate ? (
                <button
                  type="button"
                  onClick={() => void handleSubmitComment()}
                  disabled={isSubmitting}
                  className={PRIMARY_BUTTON_CLASS}
                >
                  {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {isZh ? "发布" : "Post"}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => openDialog("login")}
                  className={PRIMARY_BUTTON_CLASS}
                >
                  <LogIn className="h-4 w-4" />
                  {isZh ? "登录后参与" : "Log in to join"}
                </button>
              )}
            </div>
          </div>

          {isDraggingNewComment && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-xl bg-exp-sheet/90 text-sm text-exp-ink">
              {isZh ? "松开鼠标上传图片" : "Drop to upload images"}
            </div>
          )}
        </div>
        {submitError && <p className="mt-2 text-xs text-exp-danger">{submitError}</p>}

        <div className="mt-8">
          {deleteError && (
            <div className="mb-4 rounded-lg border border-exp-danger/20 bg-exp-danger/5 px-4 py-3 text-sm text-exp-danger">
              {deleteError}
            </div>
          )}

          {isLoading ? (
            <div className="flex items-center justify-center gap-2 py-8 text-sm text-exp-muted">
              <Loader2 className="h-4 w-4 animate-spin" />
              {isZh ? "正在加载讨论" : "Loading discussion"}
            </div>
          ) : loadError ? (
            <div className="rounded-lg border border-exp-danger/20 bg-exp-danger/5 px-4 py-3 text-sm text-exp-danger">
              <p>{loadError}</p>
              <button
                type="button"
                onClick={() => void loadComments()}
                className={cn("mt-2 rounded text-sm font-medium underline underline-offset-4", FOCUS_RING_CLASS)}
              >
                {isZh ? "重新加载" : "Retry"}
              </button>
            </div>
          ) : commentTree.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm font-semibold text-exp-ink">
                {isZh ? "还没有留言" : "No comments yet"}
              </p>
              <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-exp-muted">
                {isZh
                  ? "先问一个具体问题，比如某页课件的推导，或某个资源里的异常现象"
                  : "Start with a specific question about a slide or something you noticed in a resource"}
              </p>
            </div>
          ) : (
            <div>{commentTree.map((comment) => renderComment(comment))}</div>
          )}
        </div>
      </section>

      <ConfirmDialog
        open={confirmDeleteId !== null}
        theme={theme}
        title={isZh ? "删除这条留言？" : "Delete this comment?"}
        description={isZh ? "删除后无法恢复" : "This action cannot be undone"}
        confirmLabel={isZh ? "删除" : "Delete"}
        cancelLabel={isZh ? "取消" : "Cancel"}
        isPending={deletingCommentId !== null && deletingCommentId === confirmDeleteId}
        onCancel={() => setConfirmDeleteId(null)}
        onConfirm={async () => {
          if (confirmDeleteId) {
            await handleDeleteComment(confirmDeleteId);
          }
          setConfirmDeleteId(null);
        }}
      />

      <DiscussionImageLightbox
        image={lightboxImage}
        onClose={() => setLightboxImage(null)}
        labels={{
          close: isZh ? "关闭大图预览" : "Close image preview",
          zoomIn: isZh ? "放大" : "Zoom",
          zoomOut: isZh ? "还原" : "Reset",
          zoomInAriaLabel: isZh ? "放大图片" : "zoom in image",
          zoomOutAriaLabel: isZh ? "还原图片" : "zoom out image",
          hint: isZh ? "点击图片可切换放大/还原" : "Click image to zoom in/out",
          zoomedHint: isZh ? "拖动查看细节，点击图片可还原" : "Drag to pan and click image to reset",
        }}
      />
    </>
  );
}
