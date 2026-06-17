import { Injectable, NotFoundException, InternalServerErrorException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { MetricsService } from '../metrics/metrics.service';
import * as puppeteer from 'puppeteer';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class ReportsService {
  constructor(
    private prisma: PrismaService,
    private metricsService: MetricsService,
  ) {}

  async createReport(dto: {
    clientId: string;
    name: string;
    periodStart: string;
    periodEnd: string;
    layoutConfig: any;
    scheduleType?: any;
    scheduledEmails?: string[];
    scheduledWhatsapps?: string[];
  }) {
    return this.prisma.report.create({
      data: {
        clientId: dto.clientId,
        name: dto.name,
        periodStart: new Date(dto.periodStart),
        periodEnd: new Date(dto.periodEnd),
        layoutConfig: dto.layoutConfig,
        scheduleType: dto.scheduleType || 'MANUAL',
        scheduledEmails: dto.scheduledEmails || [],
        scheduledWhatsapps: dto.scheduledWhatsapps || [],
      },
    });
  }

  async getClientReports(clientId: string) {
    return this.prisma.report.findMany({
      where: { clientId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getReport(id: string) {
    const report = await this.prisma.report.findUnique({
      where: { id },
      include: {
        client: {
          include: {
            agency: true,
          },
        },
      },
    });

    if (!report) {
      throw new NotFoundException('Relatório não encontrado.');
    }

    return report;
  }

  async generatePdf(id: string): Promise<Buffer> {
    const report = await this.getReport(id);
    const clientId = report.clientId;

    // Fetch the executive summaries and details for this report's period
    const startStr = report.periodStart.toISOString().split('T')[0];
    const endStr = report.periodEnd.toISOString().split('T')[0];

    const executive = await this.metricsService.getExecutiveMetrics(clientId, 'custom', startStr, endStr);
    const traffic = await this.metricsService.getTrafficMetrics(clientId, 'custom', startStr, endStr);
    const seo = await this.metricsService.getSeoMetrics(clientId, 'custom', startStr, endStr);

    // Build the dynamic HTML Report with responsive styled layout
    const htmlContent = this.buildReportHtml(report, executive, traffic, seo);

    // Launch Puppeteer headless browser to render PDF
    try {
      const browser = await puppeteer.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox'],
      });

      const page = await browser.newPage();
      await page.setContent(htmlContent, { waitUntil: 'networkidle0' });

      const pdfBuffer = await page.pdf({
        format: 'A4',
        printBackground: true,
        margin: {
          top: '20mm',
          right: '15mm',
          bottom: '20mm',
          left: '15mm',
        },
      });

      await browser.close();

      // Optionally save PDF path to report table
      const pdfDir = path.join(process.cwd(), 'public', 'reports');
      if (!fs.existsSync(pdfDir)) {
        fs.mkdirSync(pdfDir, { recursive: true });
      }
      const pdfPath = path.join(pdfDir, `${id}.pdf`);
      fs.writeFileSync(pdfPath, pdfBuffer);

      await this.prisma.report.update({
        where: { id },
        data: { pdfUrl: `/public/reports/${id}.pdf` },
      });

      return pdfBuffer;
    } catch (err) {
      console.error('Erro ao gerar PDF com Puppeteer:', err);
      throw new InternalServerErrorException('Falha ao gerar o arquivo PDF.');
    }
  }

  async sendReport(id: string) {
    const report = await this.prisma.report.update({
      where: { id },
      data: { lastSentAt: new Date() },
    });

    // Simulated email and whatsapp delivery
    return {
      success: true,
      sentToEmails: report.scheduledEmails,
      sentToWhatsapps: report.scheduledWhatsapps,
      timestamp: report.lastSentAt,
    };
  }

  private buildReportHtml(report: any, executive: any, traffic: any, seo: any) {
    const client = report.client;
    const agency = client.agency;
    const cards = executive.cards;

    const periodStartStr = report.periodStart.toLocaleDateString('pt-BR');
    const periodEndStr = report.periodEnd.toLocaleDateString('pt-BR');

    // Create a beautiful static SVG chart for traffic spend trend to display inside the PDF
    const pointsCount = traffic.timeline.length;
    let svgPolylinePoints = '';
    let svgWidth = 700;
    let svgHeight = 200;

    if (pointsCount > 1) {
      const maxSpend = Math.max(...traffic.timeline.map((t: any) => t.totalSpend), 10);
      traffic.timeline.forEach((t: any, idx: number) => {
        const x = (idx / (pointsCount - 1)) * (svgWidth - 40) + 20;
        const y = svgHeight - (t.totalSpend / maxSpend) * (svgHeight - 40) - 20;
        svgPolylinePoints += `${x},${y} `;
      });
    }

    return `
      <!DOCTYPE html>
      <html lang="pt-BR">
      <head>
          <meta charset="UTF-8">
          <title>${report.name}</title>
          <style>
              @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap');
              body {
                  font-family: 'Inter', sans-serif;
                  color: #1e293b;
                  background-color: #ffffff;
                  margin: 0;
                  padding: 0;
                  line-height: 1.5;
              }
              .page {
                  page-break-after: always;
                  padding: 10px;
              }
              .page:last-child {
                  page-break-after: avoid;
              }
              /* Cover Page */
              .cover {
                  height: 100vh;
                  display: flex;
                  flex-direction: column;
                  justify-content: space-between;
                  padding: 40px;
                  box-sizing: border-box;
                  border: 2px solid #3b82f6;
                  border-radius: 12px;
                  background: linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%);
              }
              .cover-header {
                  display: flex;
                  justify-content: space-between;
                  align-items: center;
              }
              .logo {
                  max-height: 60px;
                  font-weight: 700;
                  font-size: 24px;
                  color: #1e3a8a;
              }
              .cover-body {
                  margin-top: 100px;
                  margin-bottom: 100px;
              }
              .cover-title {
                  font-size: 42px;
                  font-weight: 700;
                  color: #1e3a8a;
                  margin: 0 0 10px 0;
              }
              .cover-subtitle {
                  font-size: 20px;
                  color: #475569;
                  margin: 0;
              }
              .cover-footer {
                  font-size: 14px;
                  color: #64748b;
                  border-top: 1px solid #cbd5e1;
                  padding-top: 20px;
                  display: flex;
                  justify-content: space-between;
              }
              /* Sections */
              .section-title {
                  font-size: 22px;
                  font-weight: 600;
                  color: #1e3a8a;
                  border-bottom: 2px solid #e2e8f0;
                  padding-bottom: 8px;
                  margin-top: 30px;
                  margin-bottom: 20px;
              }
              /* Metrics Grid */
              .metrics-grid {
                  display: grid;
                  grid-template-columns: repeat(3, 1fr);
                  gap: 15px;
                  margin-bottom: 30px;
              }
              .metric-card {
                  background-color: #f8fafc;
                  border: 1px solid #e2e8f0;
                  border-radius: 8px;
                  padding: 15px;
                  text-align: center;
              }
              .metric-label {
                  font-size: 12px;
                  font-weight: 500;
                  color: #64748b;
                  text-transform: uppercase;
                  margin-bottom: 5px;
              }
              .metric-value {
                  font-size: 24px;
                  font-weight: 700;
                  color: #0f172a;
              }
              /* Table Styles */
              table {
                  width: 100%;
                  border-collapse: collapse;
                  margin-bottom: 30px;
              }
              th {
                  background-color: #f1f5f9;
                  color: #475569;
                  text-align: left;
                  padding: 10px;
                  font-size: 13px;
                  font-weight: 600;
                  border-bottom: 2px solid #cbd5e1;
              }
              td {
                  padding: 10px;
                  font-size: 13px;
                  border-bottom: 1px solid #e2e8f0;
              }
              tr:last-child td {
                  border-bottom: none;
              }
              /* Chart Container */
              .chart-container {
                  margin: 20px 0;
                  text-align: center;
                  border: 1px solid #e2e8f0;
                  border-radius: 8px;
                  padding: 15px;
                  background-color: #f8fafc;
              }
              .chart-title {
                  font-size: 14px;
                  font-weight: 600;
                  margin-bottom: 15px;
                  color: #475569;
              }
          </style>
      </head>
      <body>

          <!-- PAGE 1: COVER -->
          <div class="page">
              <div class="cover">
                  <div class="cover-header">
                      <div class="logo">${agency.name}</div>
                      ${client.logoUrl ? `<img src="${client.logoUrl}" style="max-height: 50px; max-width: 150px; object-fit: contain;" />` : `<div style="font-weight:600;">${client.companyName}</div>`}
                  </div>
                  <div class="cover-body">
                      <h1 class="cover-title">${report.name}</h1>
                      <p class="cover-subtitle">Relatório Executivo de Performance e Resultados</p>
                  </div>
                  <div class="cover-footer">
                      <div><strong>Período:</strong> ${periodStartStr} até ${periodEndStr}</div>
                      <div>Gerado via <strong>miks Analytics</strong></div>
                  </div>
              </div>
          </div>

          <!-- PAGE 2: EXECUTIVE SUMMARY -->
          <div class="page">
              <h2 class="section-title">Resumo Executivo (Visão Geral)</h2>
              <div class="metrics-grid">
                  <div class="metric-card">
                      <div class="metric-label">Investimento Total</div>
                      <div class="metric-value">R$ ${cards.investimentoTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</div>
                  </div>
                  <div class="metric-card">
                      <div class="metric-label">Leads Gerados</div>
                      <div class="metric-value">${cards.leadsGerados}</div>
                  </div>
                  <div class="metric-card">
                      <div class="metric-label">Custo por Lead (CPL)</div>
                      <div class="metric-value">R$ ${cards.cpl.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</div>
                  </div>
                  <div class="metric-card">
                      <div class="metric-label">Retorno (ROAS)</div>
                      <div class="metric-value">${cards.roas}x</div>
                  </div>
                  <div class="metric-card">
                      <div class="metric-label">Conversões Ads</div>
                      <div class="metric-value">${cards.conversions}</div>
                  </div>
                  <div class="metric-card">
                      <div class="metric-label">Receita de Vendas</div>
                      <div class="metric-value">R$ ${cards.receita.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</div>
                  </div>
              </div>

              <h2 class="section-title">Evolução do Investimento Diário</h2>
              <div class="chart-container">
                  <div class="chart-title">Gráfico de Histórico de Investimento (R$)</div>
                  ${pointsCount > 1 ? `
                  <svg width="${svgWidth}" height="${svgHeight}">
                      <!-- Background lines -->
                      <line x1="20" y1="20" x2="${svgWidth - 20}" y2="20" stroke="#e2e8f0" stroke-dasharray="5,5" />
                      <line x1="20" y1="90" x2="${svgWidth - 20}" y2="90" stroke="#e2e8f0" stroke-dasharray="5,5" />
                      <line x1="20" y1="160" x2="${svgWidth - 20}" y2="160" stroke="#e2e8f0" stroke-dasharray="5,5" />
                      <!-- Line path -->
                      <polyline fill="none" stroke="#3b82f6" stroke-width="3" points="${svgPolylinePoints}" />
                  </svg>
                  ` : `<p style="color:#94a3b8; font-size:13px; margin:40px 0;">Dados insuficientes para desenhar gráfico.</p>`}
              </div>
          </div>

          <!-- PAGE 3: CHANNELS DETAILS -->
          <div class="page">
              <h2 class="section-title">Resultados por Canais de Tráfego</h2>
              <table>
                  <thead>
                      <tr>
                          <th>Canal</th>
                          <th>Investimento</th>
                          <th>Cliques</th>
                          <th>CTR</th>
                          <th>CPC</th>
                          <th>Conversões</th>
                      </tr>
                  </thead>
                  <tbody>
                      <tr>
                          <td><strong>Meta Ads</strong> (Facebook/Instagram)</td>
                          <td>R$ ${traffic.metaSummary.spend.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                          <td>${traffic.metaSummary.clicks}</td>
                          <td>${traffic.metaSummary.ctr}%</td>
                          <td>R$ ${traffic.metaSummary.cpc.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                          <td>${traffic.metaSummary.conversions}</td>
                      </tr>
                      <tr>
                          <td><strong>Google Ads</strong> (Pesquisa/Display)</td>
                          <td>R$ ${traffic.googleSummary.spend.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                          <td>${traffic.googleSummary.clicks}</td>
                          <td>${traffic.googleSummary.ctr}%</td>
                          <td>R$ ${traffic.googleSummary.cpc.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                          <td>${traffic.googleSummary.conversions}</td>
                      </tr>
                  </tbody>
              </table>

              <h2 class="section-title">Performance SEO (Google Search Console)</h2>
              <table>
                  <thead>
                      <tr>
                          <th>Cliques Orgânicos</th>
                          <th>Impressões Orgânicas</th>
                          <th>CTR Médio</th>
                          <th>Posição Média</th>
                      </tr>
                  </thead>
                  <tbody>
                      <tr>
                          <td>${seo.summary.totalClicks}</td>
                          <td>${seo.summary.totalImpressions}</td>
                          <td>${seo.summary.ctr}%</td>
                          <td>${seo.summary.avgPosition}º Lugar</td>
                      </tr>
                  </tbody>
              </table>
          </div>
      </body>
      </html>
    `;
  }
}
