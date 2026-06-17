import { PrismaClient, Role, IntegrationType } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('Iniciando o seeding do banco de dados...');

  // 1. Criar Planos
  console.log('Criando planos...');
  const planStarter = await prisma.plan.upsert({
    where: { id: 'starter-plan' },
    update: {},
    create: {
      id: 'starter-plan',
      name: 'Starter',
      price: 99.0,
      maxClients: 5,
      maxIntegrations: 5,
      features: JSON.stringify({ aiAccess: false, customPdf: false }),
    },
  });

  const planPro = await prisma.plan.upsert({
    where: { id: 'pro-plan' },
    update: {},
    create: {
      id: 'pro-plan',
      name: 'Professional Pro',
      price: 249.0,
      maxClients: 25,
      maxIntegrations: 15,
      features: JSON.stringify({ aiAccess: true, customPdf: true }),
    },
  });

  const planEnterprise = await prisma.plan.upsert({
    where: { id: 'enterprise-plan' },
    update: {},
    create: {
      id: 'enterprise-plan',
      name: 'Enterprise Agency',
      price: 499.0,
      maxClients: 100,
      maxIntegrations: 100,
      features: JSON.stringify({ aiAccess: true, customPdf: true, whiteLabel: true }),
    },
  });

  // 2. Criar Agência de Demonstração
  console.log('Criando agência de demonstração...');
  const agency = await prisma.agency.create({
    data: {
      name: 'miks Digital Agency',
      companyName: 'miks Marketing Digital Ltda',
      logoUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=150', // placeholder premium logo
    },
  });

  // 3. Criar Assinatura para a Agência (Plano Pro)
  console.log('Criando assinatura da agência...');
  await prisma.subscription.create({
    data: {
      agencyId: agency.id,
      planId: planPro.id,
      status: 'ACTIVE',
      currentPeriodStart: new Date(),
      currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 dias a partir de hoje
    },
  });

  // 4. Criar Usuários
  console.log('Criando usuários...');
  const passwordHash = await bcrypt.hash('miks1234', 10);

  // Usuário Administrador
  await prisma.user.create({
    data: {
      email: 'admin@miks.com.br',
      passwordHash,
      name: 'Miks Admin',
      role: Role.ADMIN,
    },
  });

  // Usuário de Agência
  const agencyUser = await prisma.user.create({
    data: {
      email: 'agencia@miks.com.br',
      passwordHash,
      name: 'Carlos miks (Diretor)',
      role: Role.AGENCY,
      agencyId: agency.id,
    },
  });

  // 5. Criar Cliente "Acme Corp"
  console.log('Criando cliente Acme Corp...');
  const client = await prisma.client.create({
    data: {
      agencyId: agency.id,
      name: 'Acme Corp',
      companyName: 'Acme Solutions Inc.',
      whatsapp: '+5511999998888',
      email: 'contato@acme.com',
      logoUrl: 'https://images.unsplash.com/photo-1618005198143-e5283b519a7f?w=150',
      website: 'https://acme.com',
      responsibleName: 'Juliana Silva',
    },
  });

  // Usuário de Acesso do Cliente Acme Corp
  const clientPasswordHash = await bcrypt.hash('acme1234', 10);
  await prisma.user.create({
    data: {
      email: 'cliente@acme.com',
      passwordHash: clientPasswordHash,
      name: 'Juliana Silva (Acme)',
      role: Role.CLIENT,
      clientId: client.id,
    },
  });

  // 6. Conectar Integrações para o Cliente Acme Corp
  console.log('Conectando integrações para o cliente...');
  const integrationTypes = [
    IntegrationType.META_ADS,
    IntegrationType.GOOGLE_ADS,
    IntegrationType.GA4,
    IntegrationType.SEARCH_CONSOLE,
  ];

  for (const type of integrationTypes) {
    await prisma.integrations.create({
      data: {
        clientId: client.id,
        type,
        status: 'CONNECTED',
        credentials: JSON.stringify({ mockConnected: true }),
      },
    });

    // 7. Gerar dados de métricas históricos dos últimos 30 dias para cada integração
    console.log(`Gerando métricas para integração: ${type}...`);
    const metricsData = [];

    for (let day = 0; day < 30; day++) {
      const date = new Date();
      date.setDate(date.getDate() - day);
      date.setHours(0, 0, 0, 0);

      const dayOfWeek = date.getDay();
      const multiplier = (dayOfWeek === 0 || dayOfWeek === 6) ? 0.75 : 1.15;
      const noise = 0.9 + Math.random() * 0.2;

      let metricFields = {};

      if (type === IntegrationType.META_ADS) {
        const spend = Math.round((95 + Math.sin(day / 3) * 30) * multiplier * noise * 100) / 100;
        const impressions = Math.round(spend * 55 * noise);
        const clicks = Math.round(impressions * 0.021 * noise); // 2.1% CTR
        const conversions = Math.round(clicks * 0.09 * noise);
        const revenue = Math.round(conversions * 48 * noise * 100) / 100;
        const reach = Math.round(impressions * 0.82);
        metricFields = { spend, impressions, clicks, conversions, revenue, reach };
      } else if (type === IntegrationType.GOOGLE_ADS) {
        const spend = Math.round((130 + Math.cos(day / 4) * 45) * multiplier * noise * 100) / 100;
        const impressions = Math.round(spend * 28 * noise);
        const clicks = Math.round(impressions * 0.038 * noise); // 3.8% CTR
        const conversions = Math.round(clicks * 0.07 * noise);
        const revenue = Math.round(conversions * 72 * noise * 100) / 100;
        metricFields = { spend, impressions, clicks, conversions, revenue };
      } else if (type === IntegrationType.GA4) {
        const users = Math.round((750 + Math.sin(day / 2) * 180) * multiplier * noise);
        const sessions = Math.round(users * 1.32 * noise);
        const engagementRate = Math.round((0.64 + Math.cos(day / 5) * 0.04) * 100) / 100;
        const conversions = Math.round(sessions * 0.042 * noise);
        const revenue = Math.round(conversions * 52 * noise * 100) / 100;
        metricFields = { users, sessions, engagementRate, conversions, revenue };
      } else if (type === IntegrationType.SEARCH_CONSOLE) {
        const impressions = Math.round((2800 + Math.sin(day / 6) * 600) * noise);
        const clicks = Math.round(impressions * 0.046 * noise);
        const ctr = Math.round((clicks / impressions) * 1000) / 1000;
        const avgPosition = Math.round((3.9 + Math.cos(day / 8) * 0.4) * 10) / 10;
        metricFields = { impressions, clicks, ctr, avgPosition };
      }

      metricsData.push({
        clientId: client.id,
        source: type,
        date,
        ...metricFields,
      });
    }

    await prisma.metric.createMany({
      data: metricsData,
    });
  }

  // Criar alguns leads do WhatsApp para testes
  console.log('Criando leads manuais do WhatsApp...');
  const whatsappLeads = [
    { name: 'Marcos Oliveira', whatsapp: '+5511988887777', origin: 'Instagram', notes: 'Interessado no produto A' },
    { name: 'Ana Souza', whatsapp: '+5511977776666', origin: 'Indicação', notes: 'Contato comercial direto' },
    { name: 'Rodrigo Santos', whatsapp: '+5521999994444', origin: 'Google', notes: 'Campanha de pesquisa' },
    { name: 'Beatriz Costa', whatsapp: '+5511966665555', origin: 'Facebook', notes: 'Baixou e-book' },
  ];

  for (const lead of whatsappLeads) {
    await prisma.whatsAppLead.create({
      data: {
        clientId: client.id,
        ...lead,
      },
    });
  }

  console.log('Seeding concluído com sucesso!');
}

main()
  .catch((e) => {
    console.error('Erro durante o seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
