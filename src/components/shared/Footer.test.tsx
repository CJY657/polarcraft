// @vitest-environment jsdom

import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import { Footer } from './Footer';

describe('Footer', () => {
  it('renders canonical module links and secondary support links (意见反馈 · 关于)', () => {
    render(
      <MemoryRouter>
        <Footer />
      </MemoryRouter>,
    );

    const expectedLinks: Array<[string, string]> = [
      ['基础课', '/basic-course'],
      ['经典实验', '/experiments'],
      ['实验单元', '/units'],
      ['前沿应用', '/applications'],
      ['历史时间线', '/chronicles'],
      ['计算模拟', '/demos'],
      ['偏振挑战', '/devices'],
      ['成果展示', '/gallery'],
      ['虚拟课题组', '/lab/explore'],
      ['测验', '/quiz'],
      ['意见反馈', '/feedback'],
      ['关于', '/about'],
    ];

    for (const [label, href] of expectedLinks) {
      const matches = screen.getAllByRole('link', { name: label });
      expect(matches.some((link) => link.getAttribute('href') === href)).toBe(true);
    }
  });
});
