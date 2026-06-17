import { Controller, Get, Post, Body, Param, Query, UseGuards } from '@nestjs/common';
import { MetricsService } from './metrics.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ApiTags, ApiOperation, ApiQuery, ApiBearerAuth } from '@nestjs/swagger';

@ApiTags('metrics')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('metrics')
export class MetricsController {
  constructor(private readonly metricsService: MetricsService) {}

  @Get(':clientId/executive')
  @ApiOperation({ summary: 'Obter métricas consolidadas do dashboard executivo' })
  @ApiQuery({ name: 'filter', required: true, enum: ['today', 'yesterday', 'last7days', 'last30days', 'custom'] })
  @ApiQuery({ name: 'startDate', required: false })
  @ApiQuery({ name: 'endDate', required: false })
  async getExecutive(
    @Param('clientId') clientId: string,
    @Query('filter') filter: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.metricsService.getExecutiveMetrics(clientId, filter, startDate, endDate);
  }

  @Get(':clientId/traffic')
  @ApiOperation({ summary: 'Obter métricas de tráfego pago comparativo (Meta vs Google)' })
  @ApiQuery({ name: 'filter', required: true, enum: ['today', 'yesterday', 'last7days', 'last30days', 'custom'] })
  @ApiQuery({ name: 'startDate', required: false })
  @ApiQuery({ name: 'endDate', required: false })
  async getTraffic(
    @Param('clientId') clientId: string,
    @Query('filter') filter: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.metricsService.getTrafficMetrics(clientId, filter, startDate, endDate);
  }

  @Get(':clientId/seo')
  @ApiOperation({ summary: 'Obter métricas de SEO (Google Search Console)' })
  @ApiQuery({ name: 'filter', required: true, enum: ['today', 'yesterday', 'last7days', 'last30days', 'custom'] })
  @ApiQuery({ name: 'startDate', required: false })
  @ApiQuery({ name: 'endDate', required: false })
  async getSeo(
    @Param('clientId') clientId: string,
    @Query('filter') filter: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.metricsService.getSeoMetrics(clientId, filter, startDate, endDate);
  }

  @Post(':clientId/whatsapp')
  @ApiOperation({ summary: 'Cadastrar lead do WhatsApp manualmente' })
  async addWhatsAppLead(
    @Param('clientId') clientId: string,
    @Body() dto: { name?: string; whatsapp: string; origin: string; notes?: string },
  ) {
    return this.metricsService.addWhatsAppLead(clientId, dto);
  }

  @Get(':clientId/whatsapp')
  @ApiOperation({ summary: 'Obter leads do WhatsApp cadastrados' })
  @ApiQuery({ name: 'filter', required: true, enum: ['today', 'yesterday', 'last7days', 'last30days', 'custom'] })
  @ApiQuery({ name: 'startDate', required: false })
  @ApiQuery({ name: 'endDate', required: false })
  async getWhatsAppLeads(
    @Param('clientId') clientId: string,
    @Query('filter') filter: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.metricsService.getWhatsAppLeads(clientId, filter, startDate, endDate);
  }
}
