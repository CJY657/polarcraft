// @vitest-environment jsdom

import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { UserProfile } from '@/lib/auth.service';

const mocks = vi.hoisted(() => ({
  updateProfile: vi.fn(),
  getUserSalt: vi.fn(),
}));

vi.mock('@/lib/password.util', () => ({
  preparePasswordForLogin: async (password: string, salt: string) =>
    `hashed:${password}:${salt}`,
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, fallback?: string) => fallback ?? key,
  }),
}));

vi.mock('@/contexts/ThemeContext', () => ({
  useTheme: () => ({ theme: 'light' }),
}));

vi.mock('@/components/ui/dialog', () => ({
  Dialog: ({ children, isOpen }: { children: React.ReactNode; isOpen: boolean }) =>
    isOpen ? <div>{children}</div> : null,
}));

vi.mock('@/lib/auth.service', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/auth.service')>();
  return {
    ...original,
    authApi: {
      ...original.authApi,
      updateProfile: mocks.updateProfile,
      getUserSalt: mocks.getUserSalt,
    },
  };
});

import { ProfileEditDialog } from './ProfileEditDialog';

const user: UserProfile = {
  id: 'user-1',
  username: 'alice',
  nickname: null,
  real_name: 'Alice Chen',
  show_real_name_publicly: false,
  role: 'user',
  user_type: 'student',
  avatar_url: null,
  email: 'alice@example.com',
  email_verified: false,
  created_at: '2026-08-01T00:00:00.000Z',
  updated_at: '2026-08-01T00:00:00.000Z',
  last_login_at: null,
};

describe('ProfileEditDialog account identity', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.updateProfile.mockResolvedValue(user);
    mocks.getUserSalt.mockResolvedValue({ salt: 'salt-1' });
  });

  it('loads and updates user_type independently of role', async () => {
    const onClose = vi.fn();
    const onSuccess = vi.fn();

    render(
      <ProfileEditDialog
        isOpen
        onClose={onClose}
        onSuccess={onSuccess}
        user={user}
      />
    );

    expect(screen.getByLabelText('账号身份 *')).toHaveProperty('value', 'student');
    expect(screen.getByLabelText('账号身份 *')).toHaveProperty('required', true);
    fireEvent.change(screen.getByLabelText('账号身份 *'), {
      target: { value: 'teacher' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'common.save' }));

    await waitFor(() => {
      expect(mocks.updateProfile).toHaveBeenCalledWith({
        username: 'alice',
        real_name: 'Alice Chen',
        show_real_name_publicly: false,
        email: 'alice@example.com',
        user_type: 'teacher',
      });
    });
    expect(onSuccess).toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
  });
  it('asks for the current password before replacing a bound email', async () => {
    render(
      <ProfileEditDialog isOpen onClose={vi.fn()} onSuccess={vi.fn()} user={user} />
    );

    expect(screen.queryByLabelText('当前密码 *')).toBeNull();
    fireEvent.change(screen.getByDisplayValue('alice@example.com'), {
      target: { value: 'new@example.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'common.save' }));

    expect(await screen.findByText('修改邮箱需要输入当前密码')).toBeTruthy();
    expect(mocks.updateProfile).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText('当前密码 *'), {
      target: { value: 'secret-pass' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'common.save' }));

    await waitFor(() => {
      expect(mocks.updateProfile).toHaveBeenCalledWith(
        expect.objectContaining({
          email: 'new@example.com',
          currentPassword: 'hashed:secret-pass:salt-1',
        })
      );
    });
    expect(mocks.getUserSalt).toHaveBeenCalledWith('alice');
  });

  it('binds a first email without asking for the password', async () => {
    render(
      <ProfileEditDialog
        isOpen
        onClose={vi.fn()}
        onSuccess={vi.fn()}
        user={{ ...user, email: null }}
      />
    );

    fireEvent.change(screen.getByPlaceholderText('profile.editProfile.emailPlaceholder'), {
      target: { value: 'first@example.com' },
    });
    expect(screen.queryByLabelText('当前密码 *')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'common.save' }));

    await waitFor(() => {
      expect(mocks.updateProfile).toHaveBeenCalledWith(
        expect.objectContaining({ email: 'first@example.com' })
      );
    });
    expect(mocks.updateProfile.mock.calls[0]?.[0]).not.toHaveProperty('currentPassword');
    expect(mocks.getUserSalt).not.toHaveBeenCalled();
  });
});
