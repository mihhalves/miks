import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { IntegrationType } from '@prisma/client';

@Injectable()
export class MetricsService {
  constructor(private prisma: PrismaService) {}

  resolveDateRange(filter: string, startDate?: string, endDate?: string) {
    const end = new Date();
    end.setHours(23, 59, 59, 999);
    const start = new Date();
    start.setHours(0, 0, 0, 0);

    switch (filter) {
      case 'today':
        break;
      case 'yesterday':
        start.setDate(start.getDate() - 1);
        start.setHours(0, 0, 0, 0);
        end.setDate(end.getDate() - 1);
        end.setHours(23, 59, 59, 999);
        break;
      case 'last7days':
        start.setDate(start.getDate() - 7);
        break;
      case 'last30days':
      default:
        start.setDate(start.getDate() - 30);
        break;
      case 'custom':
        if (startDate && endDate) {
          const s = new Date(startDate);
          s.setHours(0, 0, 0, 0);
          const e = new Date(endDate);
          e.setHours(23, 59, 59, 999);
          return { start: s, end: e };
        }
        start.setDate(start.getDate() - 30);
        break;
    }
    return { start, end };
  }

  async getExecutiveMetrics(clientId: string, filter: string, startDate?: string, endDate?: string) {
    const { start, end } = this.resolveDateRange(filter, startDate, endDate);

    // Fetch Ads and GA4 metrics
    const metrics = await this.prisma.metric.findMany({
      where: {
        clientId,
        date: {
          gte: start,
          lte: end,
        },
        source: {
          in: [IntegrationType.META_ADS, IntegrationType.GOOGLE_ADS, IntegrationType.GA4],
        },
      },
    });

    // Fetch manual WhatsApp leads count in this period
    const whatsappLeadsCount = await this.prisma.whatsAppLead.count({
      where: {
        clientId,
        createdAt: {
          gte: start,
          lte: end,
        },
      },
    });

    let totalSpend = 0;
    let totalClicks = 0;
    let totalImpressions = 0;
    let totalConversions = 0; // conversions from ads
    let totalRevenue = 0;
    let totalReach = 0;

    metrics.forEach((m) => {
      totalSpend += m.spend || 0;
      totalClicks += m.clicks || 0;
      totalImpressions += m.impressions || 0;
      totalConversions += m.conversions || 0;
      totalRevenue += m.revenue || 0;
      totalReach += m.reach || 0;
    });

    const leadsGerados = totalConversions + whatsappLeadsCount;
    const cpl = leadsGerados > 0 ? totalSpend / leadsGerados : 0;
    const cpc = totalClicks > 0 ? totalSpend / totalClicks : 0;
    const ctr = totalImpressions > 0 ? (totalClicks / totalImpressions) * 100 : 0;
    const cpa = totalConversions > 0 ? totalSpend / totalConversions : 0;
    const roas = totalSpend > 0 ? totalRevenue / totalSpend : 0;

    return {
      period: { start, end },
      cards: {
        investimentoTotal: Math.round(totalSpend * 100) / 100,
        leadsGerados,
        cpl: Math.round(cpl * 100) / 100,
        cpc: Math.round(cpc * 100) / 100,
        ctr: Math.round(ctr * 100) / 100,
        conversions: totalConversions,
        cpa: Math.round(cpa * 100) / 100,
        roas: Math.round(roas * 100) / 100,
        receita: Math.round(totalRevenue * 100) / 100,
      },
    };
  }

  async getTrafficMetrics(clientId: string, filter: string, startDate?: string, endDate?: string) {
    const { start, end } = this.resolveDateRange(filter, startDate, endDate);

    const metrics = await this.prisma.metric.findMany({
      where: {
        clientId,
        date: {
          gte: start,
          lte: end,
        },
        source: {
          in: [IntegrationType.META_ADS, IntegrationType.GOOGLE_ADS],
        },
      },
      orderBy: { date: 'asc' },
    });

    // Grouping by date for time-series charts
    const timeSeriesMap: { [dateStr: string]: any } = {};

    metrics.forEach((m) => {
      const dateStr = m.date.toISOString().split('T')[0];
      if (!timeSeriesMap[dateStr]) {
        timeSeriesMap[dateStr] = {
          date: dateStr,
          metaSpend: 0,
          metaClicks: 0,
          metaConversions: 0,
          googleSpend: 0,
          googleClicks: 0,
          googleConversions: 0,
          totalSpend: 0,
          totalClicks: 0,
          totalConversions: 0,
        };
      }

      const isMeta = m.source === IntegrationType.META_ADS;
      if (isMeta) {
        timeSeriesMap[dateStr].metaSpend += m.spend || 0;
        timeSeriesMap[dateStr].metaClicks += m.clicks || 0;
        timeSeriesMap[dateStr].metaConversions += m.conversions || 0;
      } else {
        timeSeriesMap[dateStr].googleSpend += m.spend || 0;
        timeSeriesMap[dateStr].googleClicks += m.clicks || 0;
        timeSeriesMap[dateStr].googleConversions += m.conversions || 0;
      }

      timeSeriesMap[dateStr].totalSpend += m.spend || 0;
      timeSeriesMap[dateStr].totalClicks += m.clicks || 0;
      timeSeriesMap[dateStr].totalConversions += m.conversions || 0;
    });

    const timeline = Object.values(timeSeriesMap).sort(
      (a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime(),
    );

    // Calculate overall summaries per source
    const metaSummary = { spend: 0, clicks: 0, conversions: 0, impressions: 0, ctr: 0, cpc: 0 };
    const googleSummary = { spend: 0, clicks: 0, conversions: 0, impressions: 0, ctr: 0, cpc: 0 };

    metrics.forEach((m) => {
      const summary = m.source === IntegrationType.META_ADS ? metaSummary : googleSummary;
      summary.spend += m.spend || 0;
      summary.clicks += m.clicks || 0;
      summary.conversions += m.conversions || 0;
      summary.impressions += m.impressions || 0;
    });

    [metaSummary, googleSummary].forEach((sum) => {
      sum.ctr = sum.impressions > 0 ? Math.round((sum.clicks / sum.impressions) * 100 * 100) / 100 : 0;
      sum.cpc = sum.clicks > 0 ? Math.round((sum.spend / sum.clicks) * 100) / 100 : 0;
      sum.spend = Math.round(sum.spend * 100) / 100;
    });

    return {
      timeline,
      metaSummary,
      googleSummary,
    };
  }

  async getSeoMetrics(clientId: string, filter: string, startDate?: string, endDate?: string) {
    const { start, end } = this.resolveDateRange(filter, startDate, endDate);

    const metrics = await this.prisma.metric.findMany({
      where: {
        clientId,
        date: {
          gte: start,
          lte: end,
        },
        source: IntegrationType.SEARCH_CONSOLE,
      },
      orderBy: { date: 'asc' },
    });

    const timeline = metrics.map((m) => ({
      date: m.date.toISOString().split('T')[0],
      clicks: m.clicks || 0,
      impressions: m.impressions || 0,
      ctr: Math.round((m.ctr || 0) * 10000) / 100, // percentage (e.g. 4.8%)
      avgPosition: m.avgPosition || 0,
    }));

    let totalClicks = 0;
    let totalImpressions = 0;
    let avgPositionSum = 0;

    metrics.forEach((m) => {
      totalClicks += m.clicks || 0;
      totalImpressions += m.impressions || 0;
      avgPositionSum += m.avgPosition || 0;
    });

    const ctr = totalImpressions > 0 ? Math.round((totalClicks / totalImpressions) * 100 * 100) / 100 : 0;
    const avgPosition = metrics.length > 0 ? Math.round((avgPositionSum / metrics.length) * 10) / 10 : 0;

    return {
      timeline,
      summary: {
        totalClicks,
        totalImpressions,
        ctr,
        avgPosition,
      },
    };
  }

  async addWhatsAppLead(clientId: string, dto: { name?: string; whatsapp: string; origin: string; notes?: string }) {
    const client = await this.prisma.client.findUnique({ where: { id: clientId } });
    if (!client) {
      throw new NotFoundException('Cliente não encontrado.');
    }

    return this.prisma.whatsAppLead.create({
      data: {
        clientId,
        name: dto.name,
        whatsapp: dto.whatsapp,
        origin: dto.origin,
        notes: dto.notes,
      },
    });
  }

  async getWhatsAppLeads(clientId: string, filter: string, startDate?: string, endDate?: string) {
    const { start, end } = this.resolveDateRange(filter, startDate, endDate);

    const leads = await this.prisma.whatsAppLead.findMany({
      where: {
        clientId,
        createdAt: {
          gte: start,
          lte: end,
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Grouping by origin
    const originMap: { [origin: string]: number } = {};
    leads.forEach((l) => {
      const origin = l.origin || 'Outros';
      originMap[origin] = (originMap[origin] || 0) + 1;
    });

    const originDistribution = Object.keys(originMap).map((name) => ({
      name,
      value: originMap[name],
    }));

    return {
      leads,
      summary: {
        totalLeads: leads.length,
      },
      originDistribution,
    };
  }
}
