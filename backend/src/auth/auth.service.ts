import { Injectable, UnauthorizedException, ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcrypt';
import { Role } from '@prisma/client';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  async registerAgency(dto: { email: string; passwordHash: string; name: string; agencyName: string }) {
    // Check if user email is already registered
    const existingUser = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (existingUser) {
      throw new ConflictException('Email já cadastrado');
    }

    // Hash the password
    const hashed = await bcrypt.hash(dto.passwordHash, 10);

    // Run in transaction to guarantee tenant atomicity
    return this.prisma.$transaction(async (tx) => {
      // 1. Create the agency
      const agency = await tx.agency.create({
        data: {
          name: dto.agencyName,
          companyName: dto.agencyName,
        },
      });

      // 2. Try to assign a default starter plan if available, or create a default one
      let defaultPlan = await tx.plan.findFirst();
      if (!defaultPlan) {
        defaultPlan = await tx.plan.create({
          data: {
            name: 'Plano Grátis',
            price: 0.0,
            maxClients: 5,
            maxIntegrations: 5,
            features: JSON.stringify({ aiAccess: true, customPdf: false }),
          },
        });
      }

      // 3. Create active subscription
      await tx.subscription.create({
        data: {
          agencyId: agency.id,
          planId: defaultPlan.id,
          status: 'ACTIVE',
          currentPeriodStart: new Date(),
          currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
        },
      });

      // 4. Create the agency user (owner)
      const user = await tx.user.create({
        data: {
          email: dto.email,
          passwordHash: hashed,
          name: dto.name,
          role: Role.AGENCY,
          agencyId: agency.id,
        },
      });

      // 5. Generate tokens
      const tokens = await this.generateTokens(user);
      await tx.user.update({
        where: { id: user.id },
        data: { refreshToken: tokens.refreshToken },
      });

      return {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          agencyId: user.agencyId,
        },
        tokens,
      };
    });
  }

  async login(dto: { email: string; passwordHash: string }) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (!user) {
      throw new UnauthorizedException('Credenciais inválidas');
    }

    const passwordMatches = await bcrypt.compare(dto.passwordHash, user.passwordHash);
    if (!passwordMatches) {
      throw new UnauthorizedException('Credenciais inválidas');
    }

    const tokens = await this.generateTokens(user);
    await this.prisma.user.update({
      where: { id: user.id },
      data: { refreshToken: tokens.refreshToken },
    });

    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        agencyId: user.agencyId,
        clientId: user.clientId,
      },
      tokens,
    };
  }

  async logout(userId: string) {
    await this.prisma.user.update({
      where: { id: userId },
      data: { refreshToken: null },
    });
    return { success: true };
  }

  async refreshTokens(userId: string, refreshToken: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user || !user.refreshToken || user.refreshToken !== refreshToken) {
      throw new UnauthorizedException('Token de atualização inválido');
    }

    const tokens = await this.generateTokens(user);
    await this.prisma.user.update({
      where: { id: user.id },
      data: { refreshToken: tokens.refreshToken },
    });

    return tokens;
  }

  private async generateTokens(user: any) {
    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      agencyId: user.agencyId,
      clientId: user.clientId,
    };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: process.env.JWT_SECRET || 'super-secret-miks-jwt-key',
        expiresIn: process.env.JWT_EXPIRES_IN || '1d',
      }),
      this.jwtService.signAsync(payload, {
        secret: process.env.JWT_REFRESH_SECRET || 'super-secret-miks-refresh-key',
        expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
      }),
    ]);

    return {
      accessToken,
      refreshToken,
    };
  }
}
