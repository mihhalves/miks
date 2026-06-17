import { Controller, Get, Post, Delete, Body, Param, UseGuards, HttpCode, HttpStatus } from '@nestjs/common';
import { IntegrationsService } from './integrations.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { IntegrationType } from '@prisma/client';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';

@ApiTags('integrations')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('integrations')
export class IntegrationsController {
  constructor(private readonly integrationsService: IntegrationsService) {}

  @Get(':clientId')
  @ApiOperation({ summary: 'Obter todas as integrações de um cliente' })
  async getClientIntegrations(@Param('clientId') clientId: string) {
    return this.integrationsService.getClientIntegrations(clientId);
  }

  @Post(':clientId/connect')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Conectar uma nova integração' })
  async connectIntegration(
    @Param('clientId') clientId: string,
    @Body() dto: { type: IntegrationType; credentials: any },
  ) {
    return this.integrationsService.connectIntegration(clientId, dto.type, dto.credentials);
  }

  @Delete(':clientId/:type')
  @ApiOperation({ summary: 'Desconectar uma integração' })
  async disconnectIntegration(
    @Param('clientId') clientId: string,
    @Param('type') type: IntegrationType,
  ) {
    return this.integrationsService.disconnectIntegration(clientId, type);
  }

  @Post(':clientId/sync')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Sincronizar métricas manualmente' })
  async syncMetrics(
    @Param('clientId') clientId: string,
    @Body() dto?: { type?: IntegrationType },
  ) {
    return this.integrationsService.syncMetrics(clientId, dto?.type);
  }
}
