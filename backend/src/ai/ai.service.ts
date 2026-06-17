import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { MetricsService } from '../metrics/metrics.service';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';

@Injectable()
export class AiService {
  private openai: OpenAI | null = null;

  constructor(
    private metricsService: MetricsService,
    private configService: ConfigService,
  ) {
    const apiKey = this.configService.get<string>('OPENAI_API_KEY');
    if (apiKey) {
      this.openai = new OpenAI({ apiKey });
    }
  }

  async generateInsights(clientId: string, filter: string, startDate?: string, endDate?: string) {
    const { start, end } = this.metricsService.resolveDateRange(filter, startDate, endDate);
    const startStr = start.toISOString().split('T')[0];
    const endStr = end.toISOString().split('T')[0];

    const executive = await this.metricsService.getExecutiveMetrics(clientId, 'custom', startStr, endStr);
    const traffic = await this.metricsService.getTrafficMetrics(clientId, 'custom', startStr, endStr);
    const seo = await this.metricsService.getSeoMetrics(clientId, 'custom', startStr, endStr);

    const dataPayload = {
      period: { start: startStr, end: endStr },
      generalMetrics: executive.cards,
      adsBreakdown: {
        meta: traffic.metaSummary,
        google: traffic.googleSummary,
      },
      seoBreakdown: seo.summary,
    };

    if (this.openai) {
      try {
        const response = await this.openai.chat.completions.create({
          model: 'gpt-4o-mini',
          messages: [
            {
              role: 'system',
              content: `Você é um analista de marketing digital e tráfego pago da agência miks Analytics.
Você deve responder estritamente em formato JSON com a seguinte estrutura de dados:
{
  "performanceSummary": "String resumindo os resultados principais do período.",
  "insights": ["Array de strings contendo análises de por que certos números subiram/desceram."],
  "recommendations": ["Array de strings contendo ações práticas a tomar."]
}
Não adicione explicações extras fora do JSON.`,
            },
            {
              role: 'user',
              content: `Analise as métricas a seguir e gere os insights:\n${JSON.stringify(dataPayload, null, 2)}`,
            },
          ],
          response_format: { type: 'json_object' },
        });

        const content = response.choices[0].message.content;
        return JSON.parse(content);
      } catch (err) {
        console.error('Erro na chamada da OpenAI API:', err);
        // Fall back to context-aware simulator
      }
    }

    // Context-Aware Simulator
    return this.generateSimulatedInsights(dataPayload);
  }

  private generateSimulatedInsights(payload: any) {
    const cards = payload.generalMetrics;
    const meta = payload.adsBreakdown.meta;
    const google = payload.adsBreakdown.google;
    const seo = payload.seoBreakdown;

    const insights = [];
    const recommendations = [];

    // General Summary
    let performanceSummary = `No período analisado, o investimento total foi de R$ ${cards.investimentoTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} gerando um total de ${cards.leadsGerados} leads com um Custo por Lead (CPL) médio de R$ ${cards.cpl.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}.`;

    if (cards.roas >= 2.0) {
      performanceSummary += ` O retorno sobre o investimento em anúncios (ROAS) foi positivo, atingindo ${cards.roas}x com uma receita consolidada de R$ ${cards.receita.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}.`;
      insights.push('A campanha demonstrou excelente eficiência de conversão direta, puxada pelo aumento do volume de receita nas conversões rastreadas.');
    } else {
      performanceSummary += ` O ROAS médio fechou em ${cards.roas}x. O desempenho indica a necessidade de refinamento dos públicos ou das ofertas para maximizar as vendas.`;
      insights.push('O custo das campanhas está ligeiramente elevado em proporção ao volume de conversões de alto valor de vendas.');
    }

    // Platform analysis
    if (meta.ctr < 2.0) {
      insights.push(`O CTR médio do Meta Ads está em ${meta.ctr}%. Uma taxa abaixo de 2% indica que os criativos podem estar sofrendo desgaste ou a segmentação não está capturando a atenção do público ideal.`);
      recommendations.push('Renovar criativos de Meta Ads focando nos primeiros 3 segundos de vídeo ou testando novos designs de imagem estática.');
    } else {
      insights.push(`Excelente taxa de clique (CTR) no Meta Ads (${meta.ctr}%), indicando criativos com alta relevância para o público selecionado.`);
    }

    if (google.spend > meta.spend) {
      insights.push('A maior fatia da verba foi destinada ao Google Ads. As campanhas de rede de pesquisa capturaram leads de fundo de funil com alta intenção.');
    } else {
      insights.push('O Meta Ads recebeu a maior parte da verba do período, gerando maior alcance de reconhecimento de marca e engajamento inicial.');
    }

    // CPA analysis
    if (google.cpc > 2.50) {
      insights.push(`O CPC médio do Google Ads está em R$ ${google.cpc.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}. Certos termos de pesquisa podem estar inflacionando o custo por clique.`);
      recommendations.push('Revisar os termos de pesquisa no Google Ads e negativar palavras-chave irrelevantes para otimizar o CPC.');
    }

    // SEO
    if (seo.avgPosition > 10) {
      insights.push(`A posição média do site no Google Orgânico está em ${seo.avgPosition}º lugar (segunda página). Isso limita o CTR orgânico médio.`);
      recommendations.push('Otimizar elementos de SEO On-Page (H1, Meta Titles e Carregamento) das principais landing pages para ranquear na primeira página.');
    } else {
      insights.push(`Excelente posicionamento orgânico médio (${seo.avgPosition}º lugar), mantendo o site em evidência nos resultados de pesquisa.`);
    }

    // Standard fallback recommendations
    if (recommendations.length === 0) {
      recommendations.push('Aumentar o orçamento gradualmente nas campanhas com melhor ROAS.');
      recommendations.push('Testar novos públicos semelhantes (Lookalike) baseados na lista de clientes atuais.');
    }

    return {
      performanceSummary,
      insights,
      recommendations,
    };
  }
}
