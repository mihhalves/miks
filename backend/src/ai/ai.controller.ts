import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { AiService } from './ai.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ApiTags, ApiOperation, ApiQuery, ApiBearerAuth } from '@nestjs/swagger';

@ApiTags('ai')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Get(':clientId/insights')
  @ApiOperation({ summary: 'Gerar insights automáticos e recomendações de IA com OpenAI' })
  @ApiQuery({ name: 'filter', required: true, enum: ['today', 'yesterday', 'last7days', 'last30days', 'custom'] })
  @ApiQuery({ name: 'startDate', required: false })
  @ApiQuery({ name: 'endDate', required: false })
  async getInsights(
    @Param('clientId') clientId: string,
    @Query('filter') filter: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.aiService.generateInsights(clientId, filter, startDate, endDate);
  }
}
