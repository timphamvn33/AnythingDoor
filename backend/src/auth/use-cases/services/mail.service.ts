import { Injectable, Logger } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import { readFileSync } from 'fs';
import { rootCertificates } from 'tls';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  async sendSignupVerificationEmail(to: string, verificationLink: string) {
    if (!process.env.SMTP_HOST) {
      throw new Error('SMTP_HOST must be configured to send verification emails.');
    }

    const info = await this.createTransport().sendMail({
      from: process.env.MAIL_FROM || process.env.SMTP_USER,
      to,
      subject: 'Verify your AnythingDoor email',
      text: `Confirm your signup using the link below within 5 minutes:\n\n${verificationLink}\n\nOnly confirm if you initiated this signup. If not, ignore this email.`,
      html: `<p>Confirm your signup within 5 minutes:</p><p><a href="${verificationLink}">Verify email and create account</a></p><p>Only confirm if you initiated this signup. If not, ignore this email.</p>`,
    });
    if (!info.accepted.length)
      throw new Error('Verification email was not accepted by the mail server.');
    this.logger.log(`Verification email sent to ${to}`);
  }

  async sendPasswordResetEmail(to: string, resetLink: string) {
    const host = process.env.SMTP_HOST;

    // Without SMTP configured (local dev), log the link instead of sending.
    if (!host) {
      this.logger.warn(`SMTP_HOST not set. Password reset link for ${to}: ${resetLink}`);
      return;
    }

    const transporter = this.createTransport();

    const info = await transporter.sendMail({
      from: process.env.MAIL_FROM || process.env.SMTP_USER,
      to,
      subject: 'Reset your AnythingDoor password',
      text: `Use the link below to reset your password. It expires in 1 hour.\n\n${resetLink}\n\nIf you did not request this, you can ignore this email.`,
      html: `<p>Use the link below to reset your password. It expires in 1 hour.</p><p><a href="${resetLink}">Reset password</a></p><p>If you did not request this, you can ignore this email.</p>`,
    });
    this.logger.log(`Password reset email sent to ${to} (accepted: ${info.accepted.length})`);
  }

  private createTransport() {
    const caFile = process.env.SMTP_CA_FILE;
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: process.env.SMTP_SECURE === 'true',
      auth: process.env.SMTP_USER
        ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
        : undefined,
      tls: caFile ? { ca: [...rootCertificates, readFileSync(caFile, 'utf8')] } : undefined,
    });
  }
}
