import { Injectable, ForbiddenException, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcrypt';
import { Role } from '@prisma/client';

@Injectable()
export class ClientsService {
  constructor(private prisma: PrismaService) {}

  async create(agencyId: string, dto: {
    name: string;
    companyName: string;
    whatsapp?: string;
    email?: string;
    logoUrl?: string;
    website?: string;
    responsibleName?: string;
    clientUserEmail?: string;
    clientUserPassword?: string;
  }) {
    // 1. Check active plan limits
    const subscription = await this.prisma.subscription.findFirst({
      where: { agencyId, status: 'ACTIVE' },
      include: { plan: true },
    });

    if (!subscription) {
      throw new ForbiddenException('Sua agência não possui uma assinatura ativa.');
    }

    const currentClientCount = await this.prisma.client.count({
      where: { agencyId },
    });

    if (currentClientCount >= subscription.plan.maxClients) {
      throw new BadRequestException(
        `Limite de clientes atingido para o seu plano (${subscription.plan.maxClients}). Faça upgrade para cadastrar mais.`,
      );
    }

    // 2. Create client record
    return this.prisma.$transaction(async (tx) => {
      const client = await tx.client.create({
        data: {
          agencyId,
          name: dto.name,
          companyName: dto.companyName,
          whatsapp: dto.whatsapp,
          email: dto.email,
          logoUrl: dto.logoUrl,
          website: dto.website,
          responsibleName: dto.responsibleName,
        },
      });

      // 3. Create client user account if email and password are provided
      if (dto.clientUserEmail && dto.clientUserPassword) {
        const existingUser = await tx.user.findUnique({
          where: { email: dto.clientUserEmail },
        });

        if (existingUser) {
          throw new BadRequestException('E-mail do usuário do cliente já está cadastrado.');
        }

        const hashed = await bcrypt.hash(dto.clientUserPassword, 10);
        await tx.user.create({
          data: {
            email: dto.clientUserEmail,
            passwordHash: hashed,
            name: dto.responsibleName || dto.name,
            role: Role.CLIENT,
            clientId: client.id,
          },
        });
      }

      return client;
    });
  }

  async findAll(user: any) {
    if (user.role === Role.ADMIN) {
      return this.prisma.client.findMany({
        include: { agency: true },
      });
    }

    if (user.role === Role.CLIENT) {
      return this.prisma.client.findMany({
        where: { id: user.clientId },
      });
    }

    // Agency users see their own clients
    return this.prisma.client.findMany({
      where: { agencyId: user.agencyId },
      include: {
        integrations: {
          select: {
            type: true,
            status: true,
          },
        },
      },
    });
  }

  async findOne(id: string, user: any) {
    const client = await this.prisma.client.findUnique({
      where: { id },
      include: {
        integrations: true,
      },
    });

    if (!client) {
      throw new NotFoundException('Cliente não encontrado.');
    }

    // Check multi-tenant rules
    if (user.role === Role.AGENCY && client.agencyId !== user.agencyId) {
      throw new ForbiddenException('Acesso negado para este cliente.');
    }
    if (user.role === Role.CLIENT && client.id !== user.clientId) {
      throw new ForbiddenException('Acesso negado.');
    }

    return client;
  }

  async update(id: string, agencyId: string, dto: any) {
    const client = await this.prisma.client.findUnique({ where: { id } });
    if (!client || client.agencyId !== agencyId) {
      throw new ForbiddenException('Cliente não pertence à sua agência.');
    }

    return this.prisma.client.update({
      where: { id },
      data: {
        name: dto.name,
        companyName: dto.companyName,
        whatsapp: dto.whatsapp,
        email: dto.email,
        logoUrl: dto.logoUrl,
        website: dto.website,
        responsibleName: dto.responsibleName,
      },
    });
  }

  async remove(id: string, agencyId: string) {
    const client = await this.prisma.client.findUnique({ where: { id } });
    if (!client || client.agencyId !== agencyId) {
      throw new ForbiddenException('Cliente não pertence à sua agência.');
    }

    await this.prisma.client.delete({ where: { id } });
    return { success: true };
  }
}
