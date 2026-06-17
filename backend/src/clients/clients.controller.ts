import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, ForbiddenException } from '@nestjs/common';
import { ClientsService } from './clients.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Role } from '@prisma/client';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';

@ApiTags('clients')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('clients')
export class ClientsController {
  constructor(private readonly clientsService: ClientsService) {}

  @Post()
  @Roles(Role.AGENCY, Role.ADMIN)
  @ApiOperation({ summary: 'Cadastrar novo cliente' })
  @ApiResponse({ status: 201, description: 'Cliente criado com sucesso' })
  async create(
    @CurrentUser() user: any,
    @Body() dto: {
      name: string;
      companyName: string;
      whatsapp?: string;
      email?: string;
      logoUrl?: string;
      website?: string;
      responsibleName?: string;
      clientUserEmail?: string;
      clientUserPassword?: string;
    },
  ) {
    if (!user.agencyId && user.role !== Role.ADMIN) {
      throw new ForbiddenException('Usuário não associado a uma agência.');
    }
    return this.clientsService.create(user.agencyId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'Listar todos os clientes visíveis' })
  async findAll(@CurrentUser() user: any) {
    return this.clientsService.findAll(user);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obter detalhes de um cliente' })
  async findOne(@Param('id') id: string, @CurrentUser() user: any) {
    return this.clientsService.findOne(id, user);
  }

  @Patch(':id')
  @Roles(Role.AGENCY, Role.ADMIN)
  @ApiOperation({ summary: 'Atualizar informações de um cliente' })
  async update(
    @Param('id') id: string,
    @CurrentUser() user: any,
    @Body() dto: any,
  ) {
    return this.clientsService.update(id, user.agencyId, dto);
  }

  @Delete(':id')
  @Roles(Role.AGENCY, Role.ADMIN)
  @ApiOperation({ summary: 'Excluir um cliente e seus dados' })
  async remove(@Param('id') id: string, @CurrentUser() user: any) {
    return this.clientsService.remove(id, user.agencyId);
  }
}
