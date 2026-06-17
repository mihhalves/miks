import { Controller, Get, Post, Body, Param, Res, UseGuards, Header, HttpStatus } from '@nestjs/common';
import { Response } from 'express';
import { ReportsService } from './reports.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';

@ApiTags('reports')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Post()
  @ApiOperation({ summary: 'Criar uma nova configuração de relatório' })
  async createReport(
    @Body() dto: {
      clientId: string;
      name: string;
      periodStart: string;
      periodEnd: string;
      layoutConfig: any;
      scheduleType?: any;
      scheduledEmails?: string[];
      scheduledWhatsapps?: string[];
    },
  ) {
    return this.reportsService.createReport(dto);
  }

  @Get('client/:clientId')
  @ApiOperation({ summary: 'Obter todos os relatórios cadastrados para um cliente' })
  async getClientReports(@Param('clientId') clientId: string) {
    return this.reportsService.getClientReports(clientId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obter detalhes de uma configuração de relatório' })
  async getReport(@Param('id') id: string) {
    return this.reportsService.getReport(id);
  }

  @Get(':id/pdf')
  @Header('Content-Type', 'application/pdf')
  @Header('Content-Disposition', 'attachment; filename="relatorio.pdf"')
  @ApiOperation({ summary: 'Gerar e baixar o relatório em formato PDF' })
  async getPdf(@Param('id') id: string, @Res() res: Response) {
    try {
      const pdfBuffer = await this.reportsService.generatePdf(id);
      res.status(HttpStatus.OK).send(pdfBuffer);
    } catch (error) {
      res.status(HttpStatus.INTERNAL_SERVER_ERROR).send({
        message: 'Erro ao gerar o PDF.',
        error: error.message,
      });
    }
  }

  @Post(':id/send')
  @ApiOperation({ summary: 'Enviar relatório manualmente por Email/WhatsApp' })
  async sendReport(@Param('id') id: string) {
    return this.reportsService.sendReport(id);
  }
}
