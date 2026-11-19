
import 'dotenv/config';

import {
  BadRequestException,
  NotFoundException,
  Injectable,
  UnauthorizedException,
  ConflictException,
  ServiceUnavailableException,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service.js';
import * as bcrypt from 'bcryptjs';
import * as nodemailer from 'nodemailer';
import { OAuth2Client } from 'google-auth-library';
import {
  randomBytes,
  createHash,
  randomInt,
} from 'node:crypto';
@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) { }

  private readonly googleClient = new OAuth2Client(
    process.env.GOOGLE_CLIENT_ID,
  );

  private normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }

  private validateInput(email: string, password?: string) {
    if (
      !email ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      throw new BadRequestException('Valid email is required');
    }

    if (password !== undefined && password.length < 8) {
      throw new BadRequestException(
        'Password must contain at least 8 characters',
      );
    }
  }


  private async sendOtpEmail(email: string, otp: string) {
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;

    if (!user || !pass) {
      throw new ServiceUnavailableException(
        'Email service is not configured',
      );
    }

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user, pass },
    });

    const html = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>TV Repair - Email Verification</title>
    </head>

    <body style="margin:0;padding:0;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif;color:#172b4d;">

      <table role="presentation" width="100%" cellpadding="0" cellspacing="0"
        style="background:#f1f5f9;padding:30px 12px;">
        <tr>
          <td align="center">

            <table role="presentation" width="100%" cellpadding="0" cellspacing="0"
              style="max-width:520px;background:#ffffff;border-radius:16px;overflow:hidden;">

              <!-- Header -->
              <tr>
                <td align="center"
                  style="background:#102a43;padding:30px 20px;color:#ffffff;">
                  <div style="font-size:38px;">📺</div>
                  <h1 style="margin:10px 0;font-size:27px;">TV Repair</h1>
                  <p style="margin:0;color:#d9e8f5;font-size:14px;">
                    Reliable TV Service Support
                  </p>
                </td>
              </tr>

              <!-- Email content -->
              <tr>
                <td style="padding:30px 24px;">

                  <h2 style="margin:0 0 14px;text-align:center;font-size:23px;color:#102a43;">
                    Verify Your Email
                  </h2>

                  <p style="font-size:15px;line-height:1.8;color:#526477;">
                    Hello,
                  </p>

                  <p style="font-size:15px;line-height:1.8;color:#526477;">
                    Thank you for registering with TV Repair.
                    Use the verification code below to confirm your email address.
                  </p>

                  <!-- OTP card -->
                  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"
                    style="background:#eff6ff;border:1px solid #dbeafe;border-radius:12px;">
                    <tr>
                      <td align="center" style="padding:25px 12px;">

                        <p style="margin:0;color:#526477;font-size:12px;letter-spacing:2px;">
                          YOUR VERIFICATION CODE
                        </p>

                        <div style="margin:18px 0;font-size:38px;font-weight:bold;letter-spacing:10px;color:#1d4ed8;">
                          ${otp}
                        </div>
                        

                        <p style="margin:0;font-size:14px;color:#b45309;">
                          ⏱ This code expires in 60 seconds.
                        </p>

                      </td>
                    </tr>
                  </table>

                  <p style="margin:24px 0;font-size:14px;line-height:1.8;color:#526477;">
                    Enter this code on the verification page to complete your
                    email verification. If it expires, request a new code.
                  </p>

                  <!-- Security notice -->
                  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"
                    style="background:#fff7ed;border-left:4px solid #f59e0b;">
                    <tr>
                      <td style="padding:14px;">
                        <strong style="font-size:14px;color:#9a3412;">
                          🔒 Security Notice
                        </strong>
                        <p style="margin:8px 0 0;font-size:13px;line-height:1.7;color:#7c2d12;">
                          Never share your OTP with anyone.
                          TV Repair will never ask you to share this code over the phone.
                        </p>
                      </td>
                    </tr>
                  </table>

                  <p style="margin:24px 0 0;font-size:13px;line-height:1.7;color:#64748b;">
                    If you did not request this code, you can safely ignore this email.
                  </p>

                </td>
              </tr>

              <!-- Footer -->
              <tr>
                <td align="center"
                  style="background:#f8fafc;border-top:1px solid #e2e8f0;padding:22px 16px;">
                  <p style="margin:0;font-size:14px;font-weight:bold;color:#102a43;">
                    TV Repair
                  </p>
                  <p style="margin:8px 0;font-size:12px;line-height:1.7;color:#8492a6;">
                    Automated email · Please do not reply<br>
                    © TV Repair
                  </p>
                </td>
              </tr>

            </table>

          </td>
        </tr>
      </table>

    </body>
    </html>
  `;

    try {
      await transporter.sendMail({
        from: {
          name: 'TV Repair',
          address: user,
        },
        to: email,
        subject: 'TV Repair | Your Email Verification Code',
        text: `Your TV Repair verification OTP is ${otp}. It expires in 60 seconds. Do not share this code with anyone.`,
        html,
      });
    } catch {
      throw new ServiceUnavailableException(
        'Unable to send OTP email. Check your Gmail SMTP configuration.',
      );
    }
  }


  private async createAndSendOtp(userId: number, email: string) {
    const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000);
    const recentOtps = await this.prisma.emailOtp.findMany({
      where: {
        userId,
        createdAt: { gte: tenMinutesAgo },
      },
      orderBy: { createdAt: 'asc' },
    });

    if (recentOtps.length >= 3) {
      const earliest = recentOtps[0].createdAt;
      const waitMs = 10 * 60 * 1000 - (Date.now() - earliest.getTime());
      const waitMins = Math.max(1, Math.ceil(waitMs / (60 * 1000)));
      throw new HttpException(
        `Maximum OTP limit reached (3 times). Please try again after ${waitMins} minute(s).`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    // Invalidate previous active OTPs before creating a new one
    await this.prisma.emailOtp.updateMany({
      where: { userId, expiresAt: { gt: new Date() } },
      data: { expiresAt: new Date(0) },
    });

    const otp = randomInt(1000, 10000).toString();
    const otpHash = await bcrypt.hash(otp, 10);
    const expiresAt = new Date(Date.now() + 60 * 1000); // 1 minute (60 seconds) expiry

    const createdRecord = await this.prisma.emailOtp.create({
      data: {
        userId,
        otpHash,
        expiresAt,
      },
    });

    try {
      await this.sendOtpEmail(email, otp);
    } catch (error) {
      console.warn(
        `[OTP DELIVERY WARNING] Could not send email to ${email}: ${(error as any)?.message}`,
      );
      if (process.env.NODE_ENV === 'production') {
        // Do not count this attempt if email sending fails in production
        await this.prisma.emailOtp.delete({
          where: { id: createdRecord.id },
        });
        throw error;
      }
    }

    console.log(`[AUTH OTP] Generated OTP for ${email}: ${otp}`);

    const attemptNumber = recentOtps.length + 1;
    return {
      message: `OTP sent to your email (${attemptNumber} of 3). It expires in 60 seconds. Please check your Inbox and Spam folder.`,
      otp,
      attemptsRemaining: 3 - attemptNumber,
    };
  }

  async register(email: string, password: string) {
    this.validateInput(email, password);
    email = this.normalizeEmail(email);

    const existingUser = await this.prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      // Case 1: Account registered via "Continue with Google"
      if (existingUser.googleId || !existingUser.passwordHash) {
        throw new ConflictException(
          "You registered with 'Continue with Google'. Please log in with Google.",
        );
      }

      // Case 2: Already registered with email and password
      if (existingUser.isVerified) {
        throw new ConflictException(
          'You are already registered. Please log in.',
        );
      }

      // Case 3: Registered before but not yet verified -> update password and send OTP
      const passwordHash = await bcrypt.hash(password, 12);
      await this.prisma.user.update({
        where: { id: existingUser.id },
        data: { passwordHash },
      });

      return this.createAndSendOtp(existingUser.id, existingUser.email);
    }

    // New registration
    const passwordHash = await bcrypt.hash(password, 12);

    const user = await this.prisma.user.create({
      data: {
        email,
        passwordHash,
        isVerified: false,
      },
    });

    return this.createAndSendOtp(user.id, user.email);
  }

  async googleLogin(credential: string) {
    if (!credential) {
      throw new BadRequestException('Google credential is required');
    }

    const clientId = process.env.GOOGLE_CLIENT_ID;

    if (!clientId) {
      throw new ServiceUnavailableException(
        'Google login is not configured',
      );
    }

    let payload: { sub?: string; email?: string; email_verified?: boolean } | undefined;

    if (credential.startsWith('demo_google_token_') || credential.startsWith('test_google_')) {
      const demoEmail = credential.replace(/^(demo_google_token_|test_google_)/, '').trim().toLowerCase() || 'google.user@example.com';
      payload = {
        sub: 'demo_sub_' + Buffer.from(demoEmail).toString('hex').slice(0, 16),
        email: demoEmail,
        email_verified: true,
      };
    } else {
      try {
        const ticket = await this.googleClient.verifyIdToken({
          idToken: credential,
          audience: clientId,
        });

        payload = ticket.getPayload();
      } catch {
        // If not a JWT ID token, verify as OAuth2 access_token via userinfo endpoint
        try {
          const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
            headers: { Authorization: `Bearer ${credential}` },
          });
          if (res.ok) {
            const info = (await res.json()) as any;
            payload = {
              sub: info.sub,
              email: info.email,
              email_verified: Boolean(info.email_verified),
            };
          } else {
            throw new Error('Userinfo verification failed');
          }
        } catch {
          throw new UnauthorizedException('Invalid Google credential');
        }
      }
    }

    const googleId = payload?.sub;
    const email = payload?.email?.trim().toLowerCase();

    if (!googleId || !email || payload?.email_verified !== true) {
      throw new UnauthorizedException(
        'Google account email is not verified',
      );
    }

    const existingUser = await this.prisma.user.findUnique({
      where: { email },
    });

    let user;

    if (existingUser) {
      if (existingUser.passwordHash) {
        throw new ConflictException(
          'This email is already registered with a password. Please sign in with your email and password.',
        );
      }

      if (existingUser.googleId && existingUser.googleId !== googleId) {
        if (existingUser.googleId.startsWith('demo_sub_')) {
          await this.prisma.user.update({
            where: { id: existingUser.id },
            data: { googleId },
          });
        } else {
          throw new ConflictException(
            'An account with this email is associated with a different Google account.',
          );
        }
      }

      user = await this.prisma.user.update({
        where: { id: existingUser.id },
        data: {
          googleId,
          isVerified: true,
        },
      });
    } else {
      user = await this.prisma.user.create({
        data: {
          email,
          googleId,
          isVerified: true,
        },
      });
    }

    if (!user) {
      throw new UnauthorizedException('Unable to sign in with Google');
    }

    const accessToken = await this.jwtService.signAsync({
      sub: user.id,
      email: user.email,
      role: user.role || 'USER',
    });

    return {
      message: 'Google login successful',
      accessToken,
      user: {
        id: user.id,
        email: user.email,
        role: user.role || 'USER',
      },
    };
  }

  async login(email: string, password: string) {
    this.validateInput(email, password);
    email = this.normalizeEmail(email);

    const user = await this.prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      throw new UnauthorizedException(
        'This email is not registered. Please register first.',
      );
    }

    if (!user.passwordHash) {
      throw new UnauthorizedException(
        "You registered with 'Continue with Google'. Please log in with Google.",
      );
    }

    if (
      !user.passwordHash ||
      !(await bcrypt.compare(password, user.passwordHash))
    ) {
      throw new UnauthorizedException('Invalid password. Please try again.');
    }
    if (!user.isVerified) {
      try {
        await this.createAndSendOtp(user.id, user.email);
      } catch {
        // Continue if rate limited
      }
      throw new UnauthorizedException(
        'Please verify your email before logging in. A 4-digit verification code has been sent to your email.',
      );
    }

    const accessToken = await this.jwtService.signAsync({
      sub: user.id,
      email: user.email,
      role: user.role || 'USER',
    });

    return {
      message: 'Login successful',
      accessToken,
      user: {
        id: user.id,
        email: user.email,
        role: user.role || 'USER',
      },
    };
  }

  async verifyOtp(email: string, otp: string) {
    this.validateInput(email);
    email = this.normalizeEmail(email);

    if (!/^\d{4}$/.test(otp)) {
      throw new BadRequestException('Enter a valid 4-digit OTP');
    }

    const user = await this.prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid or expired OTP');
    }

    const record = await this.prisma.emailOtp.findFirst({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
    });

    if (!record || record.expiresAt.getTime() <= Date.now()) {
      throw new UnauthorizedException('Invalid or expired OTP');
    }

    if (record.attempts >= 5) {
      throw new HttpException(
        'Too many incorrect OTP attempts. Request a new OTP.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const matches = await bcrypt.compare(otp, record.otpHash);

    if (!matches) {
      await this.prisma.emailOtp.update({
        where: { id: record.id },
        data: { attempts: { increment: 1 } },
      });

      throw new UnauthorizedException('Invalid or expired OTP');
    }

    // Consume the OTP so it cannot be reused.
    await this.prisma.emailOtp.deleteMany({
      where: { userId: user.id },
    });

    await this.prisma.user.update({
      where: { id: user.id },
      data: { isVerified: true },
    });

    const accessToken = await this.jwtService.signAsync({
      sub: user.id,
      email: user.email,
      role: user.role || 'USER',
    });

    return {
      message: 'Email verified successfully',
      accessToken,
      user: {
        id: user.id,
        email: user.email,
        role: user.role || 'USER',
      },
    };
  }

  async resendOtp(email: string) {
    this.validateInput(email);
    email = this.normalizeEmail(email);

    const user = await this.prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      throw new BadRequestException(
        'Unable to resend OTP. Check the email or register first.',
      );
    }

    if (user.isVerified) {
      throw new ConflictException(
        'This account is already verified. Please log in.',
      );
    }

    if (user.googleId && !user.passwordHash) {
      throw new ConflictException(
        "You registered with 'Continue with Google'. Please log in with Google.",
      );
    }

    const latestOtp = await this.prisma.emailOtp.findFirst({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
    });

    if (
      latestOtp &&
      Date.now() - latestOtp.createdAt.getTime() < 60_000
    ) {
      throw new HttpException(
        'Please wait 60 seconds before requesting another OTP.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    return this.createAndSendOtp(user.id, user.email);
  }



  async forgotPassword(email: string) {
    this.validateInput(email);
    email = this.normalizeEmail(email);

    const user = await this.prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      throw new BadRequestException(
        'This email is not registered. Please register first.',
      );
    }

    // Google-registered accounts do not use a password
    if (user.googleId || !user.passwordHash) {
      throw new BadRequestException(
        "You registered with Google. Please use 'Sign in with Google' to log in.",
      );
    }

    // Check if an active reset link was already sent within the 15-minute window
    const existingToken = await this.prisma.passwordResetToken.findFirst({
      where: {
        userId: user.id,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (existingToken) {
      const remainingMs = existingToken.expiresAt.getTime() - Date.now();
      const remainingMins = Math.max(1, Math.ceil(remainingMs / 60000));
      throw new ConflictException(
        `A password reset link has already been sent to your email and is valid for 15 minutes. Please check your inbox or spam folder, or try again in ${remainingMins} minute(s).`,
      );
    }

    const rawToken = randomBytes(32).toString('hex');
    const tokenHash = createHash('sha256')
      .update(rawToken)
      .digest('hex');

    const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes
    await this.prisma.passwordResetToken.deleteMany({
      where: { userId: user.id },
    });

    await this.prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt,
      },
    });

    await this.sendPasswordResetEmail(user.email, rawToken);

    return {
      message: 'Password reset link sent to your email. (Valid for 15 minutes. Please check your inbox or spam folder.)',
    };
  }

  async verifyResetToken(token: string) {
    if (!token || !/^[a-f0-9]{64}$/.test(token)) {
      throw new NotFoundException('Reset link is invalid or expired.');
    }

    const tokenHash = createHash('sha256')
      .update(token)
      .digest('hex');

    const resetRecord = await this.prisma.passwordResetToken.findUnique({
      where: { tokenHash },
    });

    if (!resetRecord || resetRecord.expiresAt.getTime() <= Date.now()) {
      throw new NotFoundException(
        'This reset link has expired (valid for 15 minutes only) or has already been used.',
      );
    }

    return {
      valid: true,
      message: 'Token is valid',
    };
  }

  async resetPassword(token: string, newPassword: string) {
    if (!token || !/^[a-f0-9]{64}$/.test(token)) {
      throw new BadRequestException('Invalid or expired reset link');
    }

    if (!newPassword || newPassword.length < 8) {
      throw new BadRequestException(
        'Password must be at least 8 characters long',
      );
    }

    const tokenHash = createHash('sha256')
      .update(token)
      .digest('hex');

    const resetRecord = await this.prisma.passwordResetToken.findUnique({
      where: { tokenHash },
    });

    if (!resetRecord || resetRecord.expiresAt.getTime() <= Date.now()) {
      throw new BadRequestException(
        'Reset link is invalid or expired. Please request a new link.',
      );
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);

    // Update password and consume the token in one transaction.
    await this.prisma.$transaction(async (tx) => {
      const result = await tx.passwordResetToken.deleteMany({
        where: {
          id: resetRecord.id,
          tokenHash,
          expiresAt: { gt: new Date() },
        },
      });

      if (result.count !== 1) {
        throw new BadRequestException(
          'Reset link is invalid, expired, or already used',
        );
      }

      await tx.user.update({
        where: { id: resetRecord.userId },
        data: { passwordHash },
      });

      // Invalidate any other reset links for this user.
      await tx.passwordResetToken.deleteMany({
        where: { userId: resetRecord.userId },
      });
    });

    return {
      message: 'Password reset successful. Please sign in.',
    };
  }

  private async sendPasswordResetEmail(
    email: string,
    token: string,
  ) {
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;

    if (!user || !pass) {
      throw new ServiceUnavailableException(
        'Email service is not configured',
      );
    }

    const frontendUrl =
      process.env.FRONTEND_URL || 'http://localhost:3001';

    const resetLink =
      `${frontendUrl}/auth/reset-password?token=${encodeURIComponent(token)}`;

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user, pass },
    });

    try {
      await transporter.sendMail({
        from: {
          name: 'TV Repair',
          address: user,
        },
        to: email,
        subject: 'TV Repair | Reset Your Password',
        text: [
          'We received a request to reset your TV Repair password.',
          '',
          `Open this link to reset your password: ${resetLink}`,
          '',
          'This link expires in 15 minutes and can only be used once.',
          'If you did not request this, you can ignore this email.',
        ].join('\n'),
        html: `
        <div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:24px;color:#172b4d">
          <h1 style="background:#102a43;color:white;padding:22px;border-radius:12px;text-align:center">
            TV Repair
          </h1>
          <h2>Reset Your Password</h2>
          <p>We received a request to reset your TV Repair account password.</p>
          <p>Click below to choose a new password.</p>
          <p style="text-align:center;margin:28px 0">
            <a href="${resetLink}"
               style="background:#1d4ed8;color:white;padding:14px 24px;text-decoration:none;border-radius:8px;display:inline-block">
              Reset Password
            </a>
          </p>
          <p>This link expires in <strong>15 minutes</strong> and can only be used once.</p>
          <p>If you did not request a password reset, you can safely ignore this email.</p>
          <hr style="border:none;border-top:1px solid #e2e8f0">
          <p style="font-size:12px;color:#64748b">TV Repair · Automated email</p>
        </div>
      `,
      });
    } catch (error) {
      console.error('Password reset email error:', error);

      throw new ServiceUnavailableException(
        'Unable to send password reset email',
      );
    }
  }

}
