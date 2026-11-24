/**
 * Email Service
 * 邮件服务
 *
 * Handles sending emails using Nodemailer
 * 使用 Nodemailer 处理邮件发送
 */

import nodemailer from 'nodemailer';
import { config } from '../config/index.js';
import { PasswordResetModel } from '../models/password-reset.model.js';
import { logger } from '../utils/logger.js';

/**
 * Email Service Class
 * 邮件服务类
 */
export class EmailService {
  private static transporter: nodemailer.Transporter | null = null;

  /**
   * Initialize email transporter
   * 初始化邮件传输器
   */
  private static getTransporter(): nodemailer.Transporter | null {
    if (!config.email.enabled) {
      return null;
    }

    if (this.transporter) {
      return this.transporter;
    }

    try {
      this.transporter = nodemailer.createTransport({
        host: config.email.host,
        port: config.email.port,
        secure: config.email.secure,
        auth: {
          user: config.email.user,
          pass: config.email.password,
        },
      });

      logger.info('Email transporter initialized');
      return this.transporter;
    } catch (error) {
      logger.error('Failed to initialize email transporter:', error);
      return null;
    }
  }

  /**
   * Send an email
   * 发送邮件
   */
  static async sendEmail(options: {
    to: string;
    subject: string;
    text?: string;
    html?: string;
    replyTo?: string;
  }): Promise<boolean> {
    const transporter = this.getTransporter();

    if (!transporter) {
      logger.warn('Email service is disabled or not configured');
      return false;
    }

    try {
      const info = await transporter.sendMail({
        from: `"${config.email.fromName}" <${config.email.from}>`,
        to: options.to,
        subject: options.subject,
        text: options.text,
        html: options.html,
        replyTo: options.replyTo,
      });

      logger.info(`Email sent: ${info.messageId}`);
      return true;
    } catch (error) {
      logger.error('Failed to send email:', error);
      return false;
    }
  }

  /**
   * Send password reset email
   * 发送密码重置邮件
   */
  static async sendPasswordResetEmail(
    email: string,
    username: string,
    resetToken: string
  ): Promise<boolean> {
    const resetUrl = `${config.frontendUrl}/reset-password?token=${resetToken}`;
    const expiryMinutes = PasswordResetModel.DEFAULT_EXPIRY_MINUTES;

    const subject = 'PolariScope 密码重置 | Password Reset';
    const text = `
你好 ${username}，

您请求重置 PolariScope 账户的密码。

请点击以下链接重置您的密码：
${resetUrl}

此链接将在 ${expiryMinutes} 分钟后过期。

如果您没有请求重置密码，请忽略此邮件。

---
Hello ${username},

You have requested to reset your PolariScope account password.

Please click the following link to reset your password:
${resetUrl}

This link will expire in ${expiryMinutes} minutes.

If you did not request a password reset, please ignore this email.
    `.trim();

    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
    h1 { color: #2c3e50; }
    .button { display: inline-block; padding: 12px 24px; background-color: #3498db; color: white; text-decoration: none; border-radius: 4px; margin: 20px 0; }
    .button:hover { background-color: #2980b9; }
    .footer { margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee; font-size: 12px; color: #777; }
  </style>
</head>
<body>
  <h1>PolariScope 密码重置 | Password Reset</h1>

  <p>你好 <strong>${username}</strong>，</p>
  <p>Hello <strong>${username}</strong>,</p>

  <p>您请求重置 PolariScope 账户的密码。</p>
  <p>You have requested to reset your PolariScope account password.</p>

  <p>请点击以下按钮重置您的密码：</p>
  <p>Please click the following button to reset your password:</p>

  <a href="${resetUrl}" class="button">重置密码 | Reset Password</a>

  <p>或者复制此链接到浏览器：</p>
  <p>Or copy this link to your browser:</p>
  <p style="word-break: break-all; color: #3498db;">${resetUrl}</p>

  <p><strong>此链接将在 ${expiryMinutes} 分钟后过期。</strong></p>
  <p><strong>This link will expire in ${expiryMinutes} minutes.</strong></p>

  <p>如果您没有请求重置密码，请忽略此邮件。</p>
  <p>If you did not request a password reset, please ignore this email.</p>

  <div class="footer">
    <p>© ${new Date().getFullYear()} PolariScope. 偏振光下新世界 | A New World Through Polarized Light</p>
  </div>
</body>
</html>
    `.trim();

    return await this.sendEmail({
      to: email,
      subject,
      text,
      html,
    });
  }

  /**
   * Send email verification email
   * 发送邮箱验证邮件
   */
  static async sendEmailVerification(
    email: string,
    username: string,
    verifyToken: string
  ): Promise<boolean> {
    const verifyUrl = `${config.frontendUrl}/verify-email?token=${verifyToken}`;

    const subject = 'PolariScope 邮箱验证 | Verify Your Email';
    const text = `
你好 ${username}，

请验证此邮箱，以便在忘记密码时能够收到重置链接。

请点击以下链接完成验证：
${verifyUrl}

此链接将在 24 小时后过期。

如果你没有在 PolariScope 绑定此邮箱，请忽略此邮件。

---
Hello ${username},

Please verify this email address so you can receive password reset links.

Click the following link to complete verification:
${verifyUrl}

This link will expire in 24 hours.

If you did not add this email to PolariScope, please ignore this email.
    `.trim();

    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
    h1 { color: #2c3e50; }
    .button { display: inline-block; padding: 12px 24px; background-color: #3498db; color: white; text-decoration: none; border-radius: 4px; margin: 20px 0; }
    .button:hover { background-color: #2980b9; }
    .footer { margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee; font-size: 12px; color: #777; }
  </style>
</head>
<body>
  <h1>PolariScope 邮箱验证 | Verify Your Email</h1>

  <p>你好 <strong>${username}</strong>，</p>
  <p>Hello <strong>${username}</strong>,</p>

  <p>请验证此邮箱，以便在忘记密码时能够收到重置链接。</p>
  <p>Please verify this email address so you can receive password reset links.</p>

  <a href="${verifyUrl}" class="button">验证邮箱 | Verify Email</a>

  <p>或者复制此链接到浏览器：</p>
  <p>Or copy this link to your browser:</p>
  <p style="word-break: break-all; color: #3498db;">${verifyUrl}</p>

  <p><strong>此链接将在 24 小时后过期。</strong></p>
  <p><strong>This link will expire in 24 hours.</strong></p>

  <p>如果你没有在 PolariScope 绑定此邮箱，请忽略此邮件。</p>
  <p>If you did not add this email to PolariScope, please ignore this email.</p>

  <div class="footer">
    <p>© ${new Date().getFullYear()} PolariScope. 偏振光下新世界 | A New World Through Polarized Light</p>
  </div>
</body>
</html>
    `.trim();

    return await this.sendEmail({
      to: email,
      subject,
      text,
      html,
    });
  }

  /**
   * Tell the previously bound address that the account email was replaced
   * 通知旧邮箱：账号绑定邮箱已被更换
   */
  static async sendEmailChangedNotice(
    oldEmail: string,
    username: string,
    newEmail: string
  ): Promise<boolean> {
    const maskedNewEmail = maskEmail(newEmail);
    const safeUsername = escapeHtml(username);
    const safeMasked = escapeHtml(maskedNewEmail);

    const subject = 'PolariScope 账号邮箱已更换 | Your Account Email Was Changed';
    const text = `
你好 ${username}，

你的 PolariScope 账号绑定邮箱刚刚被更换为 ${maskedNewEmail}。

如果这是你本人的操作，请忽略此邮件。
如果不是你本人操作，请立即修改密码，并联系平台管理员找回账号。

---
Hello ${username},

The email address on your PolariScope account was just changed to ${maskedNewEmail}.

If you made this change, you can ignore this email.
If you did not, please change your password immediately and contact the site administrator.
    `.trim();

    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
    h1 { color: #2c3e50; }
    .footer { margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee; font-size: 12px; color: #777; }
  </style>
</head>
<body>
  <h1>PolariScope 账号邮箱已更换 | Your Account Email Was Changed</h1>

  <p>你好 <strong>${safeUsername}</strong>，</p>
  <p>Hello <strong>${safeUsername}</strong>,</p>

  <p>你的 PolariScope 账号绑定邮箱刚刚被更换为 <strong>${safeMasked}</strong>。</p>
  <p>The email address on your PolariScope account was just changed to <strong>${safeMasked}</strong>.</p>

  <p>如果这是你本人的操作，请忽略此邮件。<strong>如果不是你本人操作，请立即修改密码，并联系平台管理员找回账号。</strong></p>
  <p>If you made this change, you can ignore this email. <strong>If you did not, please change your password immediately and contact the site administrator.</strong></p>

  <div class="footer">
    <p>© ${new Date().getFullYear()} PolariScope. 偏振光下新世界 | A New World Through Polarized Light</p>
  </div>
</body>
</html>
    `.trim();

    return await this.sendEmail({
      to: oldEmail,
      subject,
      text,
      html,
    });
  }

}

function maskEmail(email: string): string {
  const at = email.lastIndexOf('@');
  if (at <= 0) return '***';
  const local = email.slice(0, at);
  return `${local.slice(0, Math.min(2, local.length))}***${email.slice(at)}`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
