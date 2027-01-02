// @vitest-environment jsdom

import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { ProjectDiscussionSection } from './ProjectDiscussionSection';

/** Type into the contentEditable reference editor (no value setter to fire `change` on). */
function typeInto(editor: HTMLElement, text: string) {
  editor.replaceChildren(document.createTextNode(text));
  fireEvent.input(editor);
}

const mockGetProjectDiscussionComments = vi.fn();
const mockUploadProjectDiscussionImage = vi.fn();
const mockUploadProjectDiscussionVideo = vi.fn();
const mockAddProjectDiscussionComment = vi.fn();
const mockDeleteProjectDiscussionComment = vi.fn();
const mockUpdateProjectDiscussionComment = vi.fn();
const mockSearchTopicReferenceCandidates = vi.fn(async () => []);

vi.mock('@/components/ui/dialog', () => ({
  Dialog: ({ children, isOpen }: { children: unknown; isOpen: boolean }) =>
    isOpen ? <div>{children}</div> : null,
}));

vi.mock('@/lib/research.service', () => ({
  researchApi: {
    getProjectDiscussionComments: (...args: unknown[]) => mockGetProjectDiscussionComments(...args),
    uploadProjectDiscussionImage: (...args: unknown[]) => mockUploadProjectDiscussionImage(...args),
    uploadProjectDiscussionVideo: (...args: unknown[]) => mockUploadProjectDiscussionVideo(...args),
    addProjectDiscussionComment: (...args: unknown[]) => mockAddProjectDiscussionComment(...args),
    deleteProjectDiscussionComment: (...args: unknown[]) => mockDeleteProjectDiscussionComment(...args),
    updateProjectDiscussionComment: (...args: unknown[]) => mockUpdateProjectDiscussionComment(...args),
    searchTopicReferenceCandidates: (...args: unknown[]) => mockSearchTopicReferenceCandidates(...args),
  },
}));

class MockDataTransfer {
  private store: File[] = [];

  items = {
    add: (file: File) => {
      this.store.push(file);
    },
  };

  get files(): FileList {
    return this.store as unknown as FileList;
  }
}

function createComment(overrides: Record<string, unknown> = {}) {
  return {
    id: 'comment-1',
    project_id: 'project-1',
    user_id: 'user-1',
    parent_comment_id: null,
    content: '基础讨论',
    image_urls: [],
    is_deleted: false,
    created_at: '2026-04-10T08:00:00.000Z',
    updated_at: '2026-04-10T08:00:00.000Z',
    username: '研究员',
    avatar_url: null,
    video_urls: [],
    ...overrides,
  };
}

function createClipboardImageItem(file: File) {
  return {
    type: file.type,
    getAsFile: () => file,
  };
}

function openGeneralDiscussion() {
  // Comments and composer are now rendered directly without a collapsible "其它讨论" wrapper.
}

beforeAll(() => {
  vi.stubGlobal('DataTransfer', MockDataTransfer);

  Object.defineProperty(URL, 'createObjectURL', {
    writable: true,
    value: vi.fn((file: File) => `blob:${file.name}`),
  });

  Object.defineProperty(URL, 'revokeObjectURL', {
    writable: true,
    value: vi.fn(),
  });

  Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
    writable: true,
    value: vi.fn(),
  });
});

describe('ProjectDiscussionSection', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetProjectDiscussionComments.mockResolvedValue([]);
    mockUploadProjectDiscussionImage.mockResolvedValue({ url: '/uploads/test.png' });
    mockUploadProjectDiscussionVideo.mockResolvedValue({ url: '/uploads/test.mp4' });
    mockAddProjectDiscussionComment.mockResolvedValue({ id: 'new-comment' });
    mockDeleteProjectDiscussionComment.mockResolvedValue(undefined);
    mockUpdateProjectDiscussionComment.mockResolvedValue(undefined);
  });

  it('supports pasting an image into the new comment composer', async () => {
    render(
      <ProjectDiscussionSection
        projectId="project-1"
        canParticipate
        currentUserId="user-1"
      />
    );

    openGeneralDiscussion();

    const textarea = await screen.findByPlaceholderText(/支持 Ctrl\+V 粘贴图片/);
    const file = new File(['image-bytes'], 'pasted-comment.png', { type: 'image/png' });

    fireEvent.paste(textarea, {
      clipboardData: {
        items: [createClipboardImageItem(file)],
      },
    });

    await waitFor(() => {
      expect(screen.getByAltText('pasted-comment.png')).toBeTruthy();
    });
  });

  it('supports pasting an image into a reply composer', async () => {
    mockGetProjectDiscussionComments.mockResolvedValue([createComment()]);

    render(
      <ProjectDiscussionSection
        projectId="project-1"
        canParticipate
        currentUserId="user-1"
      />
    );

    openGeneralDiscussion();

    await screen.findByText('基础讨论');
    fireEvent.click(screen.getByRole('button', { name: '回复' }));

    const replyTextarea = await screen.findByPlaceholderText('补充你的看法、建议或追问（支持 Ctrl+V 粘贴图片）');
    const file = new File(['image-bytes'], 'pasted-reply.png', { type: 'image/png' });

    fireEvent.paste(replyTextarea, {
      clipboardData: {
        items: [createClipboardImageItem(file)],
      },
    });

    await waitFor(() => {
      expect(screen.getByAltText('pasted-reply.png')).toBeTruthy();
    });
  });

  it('uploads a video attachment with a new comment', async () => {
    const { container } = render(
      <ProjectDiscussionSection
        projectId="project-1"
        canParticipate
        currentUserId="user-1"
      />
    );

    openGeneralDiscussion();

    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File(['video-bytes'], 'demo.mp4', { type: 'video/mp4' });

    fireEvent.change(fileInput, {
      target: {
        files: [file],
      },
    });

    await waitFor(() => {
      expect(container.querySelector('video[src="blob:demo.mp4"]')).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: '发布' }));

    await waitFor(() => {
      expect(mockUploadProjectDiscussionVideo).toHaveBeenCalledWith('project-1', file);
    });
    expect(mockAddProjectDiscussionComment).toHaveBeenCalledWith('project-1', {
      content: '',
      imageUrls: [],
      videoUrls: ['/uploads/test.mp4'],
    });
  });

  it('renders all root comments directly in a flat stream without topic accordions', async () => {
    mockGetProjectDiscussionComments.mockResolvedValue([
      createComment({
        id: 'question-0-root',
        content: '问题一答案',
        question_index: 0,
      }),
      createComment({
        id: 'question-0-reply',
        parent_comment_id: 'question-0-root',
        content: '问题一追问',
        user_id: 'user-2',
        updated_at: '2026-04-12T08:00:00.000Z',
      }),
      createComment({
        id: 'question-1-root',
        content: '问题二答案',
        question_index: 1,
      }),
      createComment({
        id: 'legacy-general',
        content: '旧版其它讨论',
      }),
    ]);

    render(
      <ProjectDiscussionSection
        projectId="project-1"
        canParticipate
        currentUserId="user-1"
        outline={{
          topicSummary: '研究摘要',
          questions: ['第一个核心问题', '第二个核心问题'],
          hypotheses: [],
        }}
      />
    );

    expect(await screen.findByText('问题一答案')).toBeTruthy();
    expect(screen.getByText('问题二答案')).toBeTruthy();
    expect(screen.getByText('旧版其它讨论')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /其它讨论/ })).toBeNull();
  });

  it('posts a top-level comment directly from the composer', async () => {
    render(
      <ProjectDiscussionSection
        projectId="project-1"
        canParticipate
        currentUserId="user-1"
      />
    );

    const composer = await screen.findByPlaceholderText(/写下你的问题、观察或建议/);
    typeInto(composer, '我的讨论内容');
    fireEvent.click(screen.getByRole('button', { name: '发布' }));

    await waitFor(() => {
      expect(mockAddProjectDiscussionComment).toHaveBeenCalledWith('project-1', {
        content: '我的讨论内容',
        imageUrls: [],
        videoUrls: [],
      });
    });
  });

  it('sends parentCommentId when replying to a comment', async () => {
    mockGetProjectDiscussionComments.mockResolvedValue([
      createComment({
        id: 'question-root',
        content: '问题答案',
        question_index: 0,
      }),
    ]);

    render(
      <ProjectDiscussionSection
        projectId="project-1"
        canParticipate
        currentUserId="user-1"
      />
    );

    await screen.findByText('问题答案');
    fireEvent.click(screen.getByRole('button', { name: '回复' }));
    typeInto(screen.getByPlaceholderText('补充你的看法、建议或追问（支持 Ctrl+V 粘贴图片）'), '继续追问');
    fireEvent.click(screen.getByRole('button', { name: '发送回复' }));

    await waitFor(() => {
      expect(mockAddProjectDiscussionComment).toHaveBeenCalledWith('project-1', {
        content: '继续追问',
        parentCommentId: 'question-root',
        imageUrls: [],
        videoUrls: [],
      });
    });
  });

  it('keeps nested replies collapsed by default', async () => {
    mockGetProjectDiscussionComments.mockResolvedValue([
      createComment({
        id: 'question-root',
        content: '问题答案',
        question_index: 0,
      }),
      createComment({
        id: 'first-reply',
        parent_comment_id: 'question-root',
        content: '一级追问',
      }),
      createComment({
        id: 'nested-reply',
        parent_comment_id: 'first-reply',
        content: '二级追问',
      }),
    ]);

    render(
      <ProjectDiscussionSection
        projectId="project-1"
        canParticipate
        currentUserId="user-1"
      />
    );

    await screen.findByText('问题答案');
    expect(screen.queryByText('一级追问')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /展开 2 条回复/ }));
    expect(await screen.findByText('一级追问')).toBeTruthy();
    expect(screen.queryByText('二级追问')).toBeNull();
  });

  it('scrolls to the comment composer when jumped to comments', async () => {
    render(
      <ProjectDiscussionSection
        projectId="project-1"
        canParticipate
        currentUserId="user-1"
        jumpRequest={{ section: 'comments', version: 1 }}
      />
    );

    await waitFor(() => {
      expect(HTMLElement.prototype.scrollIntoView).toHaveBeenCalled();
    });
    expect(vi.mocked(HTMLElement.prototype.scrollIntoView).mock.contexts[0]).toBe(
      document.getElementById('discussion-comments')
    );
  });

  it('expands reply ancestors and scrolls to a targeted reply', async () => {
    mockGetProjectDiscussionComments.mockResolvedValue([
      createComment({
        id: 'parent-comment',
        content: '父级讨论',
        question_index: 0,
      }),
      createComment({
        id: 'middle-reply',
        parent_comment_id: 'parent-comment',
        content: '中间回复',
        user_id: 'user-2',
        username: '回复者',
      }),
      createComment({
        id: 'reply-comment',
        parent_comment_id: 'middle-reply',
        content: '目标回复',
        user_id: 'user-3',
        username: '目标回复者',
      }),
    ]);

    render(
      <ProjectDiscussionSection
        projectId="project-1"
        canParticipate
        currentUserId="user-1"
        jumpRequest={{ section: 'comments', commentId: 'reply-comment', version: 1 }}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('目标回复')).toBeTruthy();
    });
    await waitFor(() => {
      const scrollMock = vi.mocked(HTMLElement.prototype.scrollIntoView);
      const scrollContexts = scrollMock.mock.contexts;
      expect(scrollContexts[scrollContexts.length - 1]).toBe(
        document.getElementById('discussion-comment-reply-comment')
      );
    });
  });

  it('resets the lightbox zoom state after closing and reopening an image', async () => {
    mockGetProjectDiscussionComments.mockResolvedValue([
      createComment({
        image_urls: ['/uploads/discussion-image.png'],
      }),
    ]);

    render(
      <ProjectDiscussionSection
        projectId="project-1"
        canParticipate
        currentUserId="user-1"
      />
    );

    openGeneralDiscussion();
    await screen.findByText('基础讨论');

    fireEvent.click(screen.getAllByAltText('研究员 上传的图片 1')[0]);

    const zoomButton = await screen.findByRole('button', { name: '放大图片' });
    expect(zoomButton.getAttribute('aria-pressed')).toBe('false');
    expect(screen.getByTestId('discussion-lightbox-image').getAttribute('data-zoomed')).toBe('false');

    fireEvent.click(zoomButton);

    expect(screen.getByRole('button', { name: '还原图片' }).getAttribute('aria-pressed')).toBe(
      'true'
    );
    expect(screen.getByTestId('discussion-lightbox-image').getAttribute('data-zoomed')).toBe(
      'true'
    );

    fireEvent.click(screen.getByRole('button', { name: '关闭大图预览' }));

    await waitFor(() => {
      expect(screen.queryByTestId('discussion-lightbox-image')).toBeNull();
    });

    fireEvent.click(screen.getAllByAltText('研究员 上传的图片 1')[0]);

    expect((await screen.findByRole('button', { name: '放大图片' })).getAttribute('aria-pressed')).toBe(
      'false'
    );
    expect(screen.getByTestId('discussion-lightbox-image').getAttribute('data-zoomed')).toBe(
      'false'
    );
  });

  it('asks for confirmation before deleting a comment', async () => {
    mockGetProjectDiscussionComments.mockResolvedValue([createComment()]);

    render(
      <ProjectDiscussionSection
        projectId="project-1"
        canParticipate
        currentUserId="user-1"
      />
    );

    openGeneralDiscussion();
    await screen.findByText('基础讨论');

    fireEvent.click(screen.getByRole('button', { name: '删除' }));

    // Confirm window is shown and nothing is deleted yet.
    expect(screen.getByText('删除这条留言？')).toBeTruthy();
    expect(mockDeleteProjectDiscussionComment).not.toHaveBeenCalled();

    // The dialog's confirm button is the second "删除" button.
    const deleteButtons = screen.getAllByRole('button', { name: '删除' });
    fireEvent.click(deleteButtons[deleteButtons.length - 1]);

    await waitFor(() => {
      expect(mockDeleteProjectDiscussionComment).toHaveBeenCalledWith('comment-1');
    });
  });

  it('lets the author edit their own comment inline and shows the edited marker', async () => {
    mockGetProjectDiscussionComments
      .mockResolvedValueOnce([createComment()])
      .mockResolvedValueOnce([
        createComment({
          content: '修改后的讨论',
          updated_at: '2026-04-11T08:00:00.000Z',
        }),
      ]);

    render(
      <ProjectDiscussionSection
        projectId="project-1"
        canParticipate
        currentUserId="user-1"
      />
    );

    openGeneralDiscussion();
    await screen.findByText('基础讨论');

    fireEvent.click(screen.getByRole('button', { name: '编辑' }));
    const editor = screen.getByLabelText('编辑留言内容');
    expect(editor.textContent).toBe('基础讨论');

    typeInto(editor, '修改后的讨论');
    fireEvent.click(screen.getByRole('button', { name: '保存修改' }));

    await waitFor(() => {
      expect(mockUpdateProjectDiscussionComment).toHaveBeenCalledWith('comment-1', '修改后的讨论');
    });
    expect(await screen.findByText('修改后的讨论')).toBeTruthy();
    expect(screen.getByText('已编辑')).toBeTruthy();
  });

  it('hides the edit action on other members comments', async () => {
    mockGetProjectDiscussionComments.mockResolvedValue([
      createComment({ user_id: 'user-2', username: '其他成员' }),
    ]);

    render(
      <ProjectDiscussionSection
        projectId="project-1"
        canParticipate
        currentUserId="user-1"
      />
    );

    openGeneralDiscussion();
    await screen.findByText('基础讨论');

    expect(screen.queryByRole('button', { name: '编辑' })).toBeNull();
  });

  it('rejects saving an empty edit on a text-only comment', async () => {
    mockGetProjectDiscussionComments.mockResolvedValue([createComment()]);

    render(
      <ProjectDiscussionSection
        projectId="project-1"
        canParticipate
        currentUserId="user-1"
      />
    );

    openGeneralDiscussion();
    await screen.findByText('基础讨论');

    fireEvent.click(screen.getByRole('button', { name: '编辑' }));
    typeInto(screen.getByLabelText('编辑留言内容'), '   ');
    fireEvent.click(screen.getByRole('button', { name: '保存修改' }));

    expect(await screen.findByText('留言内容不能为空')).toBeTruthy();
    expect(mockUpdateProjectDiscussionComment).not.toHaveBeenCalled();
  });

  it('renders the first 20 threads and expands older ones on demand', async () => {
    const manyThreads = Array.from({ length: 25 }, (_, index) =>
      createComment({
        id: `thread-${index}`,
        content: `讨论串 ${index}`,
        created_at: new Date(Date.UTC(2026, 0, 1, 0, index)).toISOString(),
        updated_at: new Date(Date.UTC(2026, 0, 1, 0, index)).toISOString(),
      })
    );
    mockGetProjectDiscussionComments.mockResolvedValue(manyThreads);

    render(
      <ProjectDiscussionSection
        projectId="project-1"
        canParticipate
        currentUserId="user-1"
      />
    );

    openGeneralDiscussion();

    // 顶层按时间倒序排列：最新的 24 号先出现，最早的 0-4 号先被折叠
    await screen.findByText('讨论串 24');
    expect(screen.getByText('讨论串 5')).toBeTruthy();
    expect(screen.queryByText('讨论串 4')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /展开更早的讨论（还有 5 条）/ }));

    expect(await screen.findByText('讨论串 0')).toBeTruthy();
    expect(screen.queryByText(/展开更早的讨论/)).toBeNull();
  });

  it('renders owner, member, and teacher role badges next to comment authors', async () => {
    mockGetProjectDiscussionComments.mockResolvedValue([
      createComment({
        id: 'comment-owner',
        user_id: 'owner-1',
        username: '林组长',
        content: '组长开场说明',
        member_role: 'owner',
        user_type: 'student',
      }),
      createComment({
        id: 'comment-member',
        user_id: 'member-1',
        username: '陈同学',
        content: '成员补充数据',
        member_role: 'member',
        user_type: 'student',
      }),
      createComment({
        id: 'comment-teacher',
        user_id: 'teacher-1',
        username: '张老师',
        content: '教师学术建议',
        member_role: null,
        user_type: 'teacher',
      }),
    ]);

    render(
      <ProjectDiscussionSection
        projectId="project-1"
        canParticipate
        currentUserId="owner-1"
      />
    );

    await screen.findByText('组长开场说明');

    const ownerComment = document.getElementById('discussion-comment-comment-owner')!;
    expect(ownerComment.querySelector('[data-testid="comment-role-badge-owner"]')?.textContent).toBe('组长');
    expect(ownerComment.querySelector('[data-testid="comment-role-badge-teacher"]')).toBeNull();

    const memberComment = document.getElementById('discussion-comment-comment-member')!;
    expect(memberComment.querySelector('[data-testid="comment-role-badge-member"]')?.textContent).toBe('成员');

    const teacherComment = document.getElementById('discussion-comment-comment-teacher')!;
    expect(teacherComment.querySelector('[data-testid="comment-role-badge-teacher"]')?.textContent).toBe('教师');
    expect(teacherComment.querySelector('[data-testid="comment-role-badge-owner"]')).toBeNull();
    expect(teacherComment.querySelector('[data-testid="comment-role-badge-member"]')).toBeNull();
  });
});
