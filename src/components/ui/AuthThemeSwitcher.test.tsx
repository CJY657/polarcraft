// @vitest-environment jsdom

import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthThemeSwitcher } from './AuthThemeSwitcher';

const mocks = vi.hoisted(() => ({
  isAuthenticated: true,
  isSystemHealthy: true,
  openDialog: vi.fn(),
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (_key: string, fallback: string) => fallback }),
}));

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ isAuthenticated: mocks.isAuthenticated }),
}));

vi.mock('@/contexts/SystemContext', () => ({
  useSystem: () => ({ isSystemHealthy: mocks.isSystemHealthy }),
}));

vi.mock('@/stores/authDialogStore', () => ({
  useAuthDialogStore: (selector: (state: { openDialog: typeof mocks.openDialog }) => unknown) =>
    selector({ openDialog: mocks.openDialog }),
}));

vi.mock('@/components/ui/InboxDropdown', () => ({
  InboxDropdown: () => <div data-testid="inbox-dropdown" />,
}));

vi.mock('@/components/ui/UserDropdown', () => ({
  UserDropdown: () => <div data-testid="user-dropdown" />,
}));

vi.mock('@/components/ui/WebsiteUpdatesDropdown', () => ({
  WebsiteUpdatesDropdown: () => <div data-testid="website-updates-dropdown" />,
}));

describe('AuthThemeSwitcher website updates', () => {
  beforeEach(() => {
    mocks.isAuthenticated = true;
    mocks.isSystemHealthy = true;
  });

  it.each([true, false])('renders the megaphone before the bell (compact: %s)', (compact) => {
    render(<AuthThemeSwitcher compact={compact} />);

    const updates = screen.getByTestId('website-updates-dropdown');
    const inbox = screen.getByTestId('inbox-dropdown');
    expect(updates.compareDocumentPosition(inbox) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('hides the megaphone from guests', () => {
    mocks.isAuthenticated = false;
    render(<AuthThemeSwitcher />);

    expect(screen.queryByTestId('website-updates-dropdown')).toBeNull();
    expect(screen.queryByTestId('inbox-dropdown')).toBeNull();
  });
});
