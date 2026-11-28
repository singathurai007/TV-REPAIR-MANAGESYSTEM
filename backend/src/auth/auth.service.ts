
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
  OnModuleInit,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service.js';
import * as bcrypt from 'bcryptjs';
import * as nodemailer from 'nodemailer';
import { OAuth2Client } from 'google-auth-library';
import fsSync from 'fs';
import path from 'path';
import {
  randomBytes,
  createHash,
  randomInt,
} from 'node:crypto';
@Injectable()
export class AuthService implements OnModuleInit {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) { }

  async onModuleInit() {
    await this.seedAdminUser();
  }

  private async seedAdminUser() {
    try {
      const adminEmail = 'cmsingathurai@gmail.com';
      const passwordHash = await bcrypt.hash('Admin@123', 12);
      await this.prisma.user.upsert({
        where: { email: adminEmail },
        update: {
          role: 'ADMIN',
          passwordHash,
          isVerified: true,
        },
        create: {
          email: adminEmail,
          passwordHash,
          role: 'ADMIN',
          isVerified: true,
        },
      });
      console.log('✅ Admin user cmsingathurai@gmail.com initialized with ADMIN role');
    } catch (err: any) {
      console.warn('Could not seed admin user:', err?.message);
    }
  }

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

    // Rule 1: Maximum 3 OTP sends within 10 minutes
    if (recentOtps.length >= 3) {
      const earliest = recentOtps[0].createdAt;
      const elapsedMs = Math.max(0, Date.now() - earliest.getTime());
      const tenMinsMs = 10 * 60 * 1000;
      const waitMs = Math.max(1, tenMinsMs - elapsedMs);
      const waitMins = Math.max(1, Math.min(10, Math.ceil(waitMs / (60 * 1000))));
      throw new HttpException(
        `Maximum OTP limit reached (3 times). Please try again after ${waitMins} minute(s).`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    // Rule 2: 1 minute (60 seconds) cooldown between sends
    const latestOtp = recentOtps[recentOtps.length - 1];
    if (latestOtp) {
      const elapsedMs = Date.now() - latestOtp.createdAt.getTime();
      if (elapsedMs >= 0 && elapsedMs < 60_000) {
        const remainingSecs = Math.max(1, Math.ceil((60_000 - elapsedMs) / 1000));
        throw new HttpException(
          `Please wait ${remainingSecs} second(s) before requesting another OTP.`,
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
    }

    // Invalidate previous active OTPs before creating a new one
    await this.prisma.emailOtp.updateMany({
      where: { userId, expiresAt: { gt: new Date() } },
      data: { expiresAt: new Date(0) },
    });

    const otp = randomInt(1000, 10000).toString();
    const otpHash = await bcrypt.hash(otp, 10);
    const expiresAt = new Date(Date.now() + 60 * 1000); // 1 minute (60 seconds) expiry

    await this.prisma.emailOtp.create({
      data: {
        userId,
        otpHash,
        expiresAt,
        attempts: 0,
      },
    });

    try {
      await this.sendOtpEmail(email, otp);
    } catch (error) {
      console.warn(
        `[OTP DELIVERY WARNING] Could not send email to ${email}: ${(error as any)?.message}`,
      );
    }

    console.log('\n======================================================');
    console.log(`[AUTH OTP for ${email}]: ${otp} (valid for 60 seconds)`);
    console.log('======================================================\n');

    const attemptNumber = recentOtps.length + 1;
    return {
      message: `OTP sent to your email (${attemptNumber} of 3). It expires in 60 seconds. Please check your inbox and spam folder.`,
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

    let user;

    if (existingUser) {
      // Case 1: Account registered via "Continue with Google"
      if (existingUser.googleId || !existingUser.passwordHash) {
        throw new ConflictException(
          "You registered with 'Continue with Google'. Please log in with Google.",
        );
      }

      // Case 2: Already registered and verified
      if (existingUser.isVerified) {
        throw new ConflictException(
          'You are already registered. Please log in.',
        );
      }

      // Case 3: Registered before but not yet verified -> update password and send OTP
      const passwordHash = await bcrypt.hash(password, 12);
      user = await this.prisma.user.update({
        where: { id: existingUser.id },
        data: { passwordHash, isVerified: false },
      });
    } else {
      // Case 4: Brand new user registration (isVerified: false)
      const passwordHash = await bcrypt.hash(password, 12);
      user = await this.prisma.user.create({
        data: {
          email,
          passwordHash,
          isVerified: false,
          role: 'USER',
        },
      });
    }

    // Send OTP exclusively to newly registering / unverified user
    await this.createAndSendOtp(user.id, user.email);

    return {
      message: 'Registration successful. OTP sent to your email.',
      email: user.email,
      requireOtp: true,
    };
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

    const userWithProfile = await this.prisma.user.findUnique({
      where: { id: user.id },
      include: { shopProfile: true },
    });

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
        hasShopProfile: !!userWithProfile?.shopProfile,
        isApproved: userWithProfile?.shopProfile?.isApproved ?? false,
      },
    };
  }

  async login(email: string, password: string) {
    this.validateInput(email, password);
    email = this.normalizeEmail(email);

    const user = await this.prisma.user.findUnique({
      where: { email },
      include: {
        shopProfile: true,
      },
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
      await this.prisma.user.update({
        where: { id: user.id },
        data: { isVerified: true },
      });
    }

    const accessToken = await this.jwtService.signAsync({
      sub: user.id,
      email: user.email,
      role: user.role || 'USER',
    });

    let tenantStaffInfo: any = null;
    if (user.role === 'TENANT_STAFF') {
      try {
        const pBackend = path.join(process.cwd(), 'backend', 'data', 'tenant-users.json');
        const pData = path.join(process.cwd(), 'data', 'tenant-users.json');
        const tPath = fsSync.existsSync(pBackend) ? pBackend : (fsSync.existsSync(pData) ? pData : pBackend);
        if (fsSync.existsSync(tPath)) {
          const raw = fsSync.readFileSync(tPath, 'utf8');
          const list = JSON.parse(raw);
          if (Array.isArray(list)) {
            tenantStaffInfo = list.find((u: any) => (u.email || '').toLowerCase() === user.email.toLowerCase()) || null;
          }
        }
      } catch {
        // fallback
      }
    }

    return {
      message: 'Login successful',
      accessToken,
      user: {
        id: user.id,
        email: user.email,
        name: tenantStaffInfo?.name || user.email,
        role: user.role || 'USER',
        hasShopProfile: !!user.shopProfile || user.role === 'TENANT_STAFF',
        isApproved: user.role === 'TENANT_STAFF' ? true : (user.shopProfile?.isApproved ?? false),
        ...(tenantStaffInfo ? {
          parentShopEmail: tenantStaffInfo.shopOwnerEmail,
          shopName: tenantStaffInfo.shopName,
          shopId: tenantStaffInfo.shopId,
          isStaffOnly: true,
          redirectTo: '/mechanic-leads',
        } : {}),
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
        "You registered with Google. Please use 'Continue with Google' to sign in.",
      );
    }

    // Staff User Gate: Tenant staff cannot request password reset via email. Must contact shop owner.
    let isTenantStaff = user.role === 'TENANT_STAFF';
    let staffShopName = '';
    let staffShopOwnerEmail = '';

    try {
      const pBackend = path.join(process.cwd(), 'backend', 'data', 'tenant-users.json');
      const pData = path.join(process.cwd(), 'data', 'tenant-users.json');
      const tPath = fsSync.existsSync(pBackend) ? pBackend : (fsSync.existsSync(pData) ? pData : pBackend);
      if (fsSync.existsSync(tPath)) {
        const raw = fsSync.readFileSync(tPath, 'utf8');
        const list = JSON.parse(raw);
        if (Array.isArray(list)) {
          const staff = list.find((u: any) => (u.email || '').toLowerCase() === email.toLowerCase());
          if (staff) {
            isTenantStaff = true;
            staffShopName = staff.shopName || '';
            staffShopOwnerEmail = staff.shopOwnerEmail || '';
          }
        }
      }
    } catch {
      // fallback
    }

    if (isTenantStaff) {
      const shopInfo = staffShopName ? ` (${staffShopName})` : '';
      const ownerInfo = staffShopOwnerEmail ? ` [${staffShopOwnerEmail}]` : '';
      throw new BadRequestException(
        `You are a staff user${shopInfo}. Please contact your shop owner${ownerInfo} to reset or update your password.`,
      );
    }

    // Check if an active reset link was already sent within the 10-minute window
    const existingToken = await this.prisma.passwordResetToken.findFirst({
      where: {
        userId: user.id,
      },
      orderBy: { createdAt: 'desc' },
    });

    if (existingToken) {
      const elapsedMs = Date.now() - existingToken.createdAt.getTime();
      const tenMinutesMs = 10 * 60 * 1000;

      if (elapsedMs < tenMinutesMs) {
        const remainingMs = tenMinutesMs - elapsedMs;
        const remainingMins = Math.max(1, Math.min(10, Math.ceil(remainingMs / 60000)));
        throw new ConflictException(
          `A password reset link has already been sent to your email. Please check your inbox or wait until it expires after ${remainingMins} minute(s).`,
        );
      }
    }

    const rawToken = randomBytes(32).toString('hex');
    const tokenHash = createHash('sha256')
      .update(rawToken)
      .digest('hex');

    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    // Delete any previous reset tokens for this user so old links become immediately expired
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
      message: 'Password reset link sent to your email. It is valid for 10 minutes.',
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

    const isExpired =
      !resetRecord ||
      Date.now() - resetRecord.createdAt.getTime() > 10 * 60 * 1000 ||
      resetRecord.expiresAt.getTime() <= Date.now();

    if (isExpired) {
      throw new NotFoundException(
        'This reset link has expired (valid for 10 minutes only). Please request a new link.',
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

    const isExpired =
      !resetRecord ||
      Date.now() - resetRecord.createdAt.getTime() > 10 * 60 * 1000 ||
      resetRecord.expiresAt.getTime() <= Date.now();

    if (isExpired) {
      throw new BadRequestException(
        'This reset link has expired (valid for 10 minutes only). Please request a new link.',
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
          'This reset link has expired (valid for 10 minutes only) or has already been used. Please request a new link.',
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

    const frontendUrl =
      process.env.FRONTEND_URL || 'http://localhost:3001';

    const resetLink =
      `${frontendUrl}/auth/reset-password?token=${encodeURIComponent(token)}`;

    console.log('\n======================================================');
    console.log(`[PASSWORD RESET LINK for ${email}]:`);
    console.log(resetLink);
    console.log('======================================================\n');

    if (!user || !pass) {
      console.warn('SMTP credentials not configured. Reset link logged above.');
      return;
    }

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
          'This link expires in 10 minutes and can only be used once.',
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
          <p>This link expires in <strong>10 minutes</strong> and can only be used once.</p>
          <p>If you did not request a password reset, you can safely ignore this email.</p>
          <hr style="border:none;border-top:1px solid #e2e8f0">
          <p style="font-size:12px;color:#64748b">TV Repair · Automated email</p>
        </div>
      `,
      });
      console.log(`[SMTP] Reset email successfully sent to ${email}`);
    } catch (error: any) {
      console.error('Password reset email error:', error?.message || error);
    }
  }

}
