import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { IntegrationType } from '@prisma/client';

@Injectable()
export class IntegrationsService {
  constructor(private prisma: PrismaService) {}

  async getClientIntegrations(clientId: string) {
    return this.prisma.integrations.findMany({
      where: { clientId },
      select: {
        id: true,
        type: true,
        status: true,
        updatedAt: true,
      },
    });
  }

  async connectIntegration(clientId: string, type: IntegrationType, credentials: any) {
    const client = await this.prisma.client.findUnique({ where: { id: clientId } });
    if (!client) {
      throw new NotFoundException('Cliente não encontrado.');
    }

    const integration = await this.prisma.integrations.upsert({
      where: {
        clientId_type: { clientId, type },
      },
      update: {
        status: 'CONNECTED',
        credentials,
        updatedAt: new Date(),
      },
      create: {
        clientId,
        type,
        status: 'CONNECTED',
        credentials,
      },
    });

    // Seed mock data for the connected integration if no metrics exist
    await this.syncMetrics(clientId, type);

    return integration;
  }

  async disconnectIntegration(clientId: string, type: IntegrationType) {
    const integration = await this.prisma.integrations.findUnique({
      where: { clientId_type: { clientId, type } },
    });

    if (!integration) {
      throw new NotFoundException('Integração não encontrada para este cliente.');
    }

    await this.prisma.integrations.delete({
      where: { clientId_type: { clientId, type } },
    });

    // Optionally delete metrics for this client and source
    await this.prisma.metric.deleteMany({
      where: { clientId, source: type },
    });

    return { success: true };
  }

  async syncMetrics(clientId: string, specificType?: IntegrationType) {
    const integrations = await this.prisma.integrations.findMany({
      where: {
        clientId,
        ...(specificType ? { type: specificType } : {}),
      },
    });

    if (integrations.length === 0) {
      return { message: 'Nenhuma integração ativa para sincronizar.', synced: 0 };
    }

    let recordsCreated = 0;

    for (const integration of integrations) {
      // In a real environment, we would invoke:
      // if (integration.type === 'META_ADS') { await this.fetchRealMetaAds(integration); }
      //
      // For this SaaS structure, we use the Hybrid-Simulator:
      // It populates the database with realistic time-series metrics over the last 30 days
      const existingMetrics = await this.prisma.metric.findFirst({
        where: { clientId, source: integration.type },
      });

      // If we already have metrics, we just update or append today's data, else seed 30 days
      const daysToSeed = existingMetrics ? 1 : 30;
      const dataToInsert = [];

      for (let i = 0; i < daysToSeed; i++) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        date.setHours(0, 0, 0, 0);

        // Avoid duplicating if we are just syncing today and it already exists
        const metricExists = await this.prisma.metric.findFirst({
          where: {
            clientId,
            source: integration.type,
            date,
          },
        });

        if (metricExists) continue;

        const baseSeed = this.generateRealisticMetrics(integration.type, i);
        dataToInsert.push({
          clientId,
          source: integration.type,
          date,
          ...baseSeed,
        });
      }

      if (dataToInsert.length > 0) {
        await this.prisma.metric.createMany({
          data: dataToInsert,
        });
        recordsCreated += dataToInsert.length;
      }
    }

    return { message: 'Métricas sincronizadas com sucesso.', synced: recordsCreated };
  }

  private generateRealisticMetrics(type: IntegrationType, dayIndex: number) {
    // Basic seasonality: weekends have lower traffic, weekday peak
    const date = new Date();
    date.setDate(date.getDate() - dayIndex);
    const dayOfWeek = date.getDay();
    const multiplier = (dayOfWeek === 0 || dayOfWeek === 6) ? 0.7 : 1.1;

    // Small random noise
    const noise = () => (0.9 + Math.random() * 0.2);

    switch (type) {
      case IntegrationType.META_ADS: {
        const spend = Math.round((120 + Math.sin(dayIndex / 3) * 40) * multiplier * noise() * 100) / 100;
        const impressions = Math.round(spend * 50 * noise());
        const clicks = Math.round(impressions * 0.018 * noise()); // 1.8% CTR
        const conversions = Math.round(clicks * 0.08 * noise());  // 8% Conversion Rate
        const revenue = Math.round(conversions * 45 * noise() * 100) / 100;
        const reach = Math.round(impressions * 0.85);

        return {
          impressions,
          reach,
          clicks,
          conversions,
          spend,
          revenue,
        };
      }

      case IntegrationType.GOOGLE_ADS: {
        const spend = Math.round((150 + Math.cos(dayIndex / 4) * 50) * multiplier * noise() * 100) / 100;
        const impressions = Math.round(spend * 25 * noise());
        const clicks = Math.round(impressions * 0.035 * noise()); // 3.5% CTR
        const conversions = Math.round(clicks * 0.06 * noise());  // 6% Conversion Rate
        const revenue = Math.round(conversions * 75 * noise() * 100) / 100;

        return {
          impressions,
          clicks,
          conversions,
          spend,
          revenue,
        };
      }

      case IntegrationType.GA4: {
        const users = Math.round((800 + Math.sin(dayIndex / 2) * 200) * multiplier * noise());
        const sessions = Math.round(users * 1.35 * noise());
        const engagementRate = Math.round((0.62 + Math.cos(dayIndex / 5) * 0.05) * 100) / 100;
        const conversions = Math.round(sessions * 0.04 * noise());
        const revenue = Math.round(conversions * 50 * noise() * 100) / 100;

        return {
          users,
          sessions,
          engagementRate,
          conversions,
          revenue,
        };
      }

      case IntegrationType.SEARCH_CONSOLE: {
        const impressions = Math.round((2500 + Math.sin(dayIndex / 7) * 500) * noise());
        const clicks = Math.round(impressions * 0.048 * noise()); // 4.8% CTR
        const ctr = Math.round((clicks / impressions) * 1000) / 1000;
        const avgPosition = Math.round((4.2 + Math.cos(dayIndex / 10) * 0.5) * 10) / 10;

        return {
          impressions,
          clicks,
          ctr,
          avgPosition,
        };
      }

      default:
        return {};
    }
  }
}
