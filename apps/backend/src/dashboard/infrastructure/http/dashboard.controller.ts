import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Post,
  Put,
  Query,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type {
  AccessibilityIndicator,
  AnalyticalReport,
  ComparisonResult,
  DashboardFilterOptions,
  DashboardOverview,
  DashboardProfile,
  DashboardSettingsDto,
  EventDetail,
  EventOccupancy,
  PageResult,
  ReportRequest,
  RetentionIndicator,
} from '@repo/utils';
import { PERMISSOES_USUARIO_PORT } from '../../../auth/application/ports/permissoes-usuario.port';
import type { PermissoesUsuarioPort } from '../../../auth/application/ports/permissoes-usuario.port';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../../../common/crud/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../../../common/crud/crud.types';
import type { Actor } from '../../application/audit';
import { CompareUseCase } from '../../application/use-cases/compare.use-case';
import { GenerateReportUseCase } from '../../application/use-cases/generate-report.use-case';
import { GetAccessibilityUseCase } from '../../application/use-cases/get-accessibility.use-case';
import { GetDashboardFiltersUseCase } from '../../application/use-cases/get-dashboard-filters.use-case';
import { GetDashboardOverviewUseCase } from '../../application/use-cases/get-dashboard-overview.use-case';
import { GetDashboardSettingsUseCase } from '../../application/use-cases/get-dashboard-settings.use-case';
import { GetEventDetailUseCase } from '../../application/use-cases/get-event-detail.use-case';
import { GetProfileUseCase } from '../../application/use-cases/get-profile.use-case';
import { GetRetentionUseCase } from '../../application/use-cases/get-retention.use-case';
import { ListEventsUseCase } from '../../application/use-cases/list-events.use-case';
import { UpdateDashboardSettingsUseCase } from '../../application/use-cases/update-dashboard-settings.use-case';
import {
  CreateComparisonBody,
  DashboardFilterQuery,
  GenerateReportBody,
  ListEventsQuery,
  OverviewQuery,
  UpdateDashboardSettingsBody,
} from './dto';

@ApiBearerAuth('JWT-auth')
@ApiTags('painel')
@Controller('dashboard')
@UseGuards(JwtAuthGuard)
export class DashboardController {
  constructor(
    private readonly overview: GetDashboardOverviewUseCase,
    private readonly profile: GetProfileUseCase,
    private readonly accessibility: GetAccessibilityUseCase,
    private readonly retention: GetRetentionUseCase,
    private readonly listEvents: ListEventsUseCase,
    private readonly eventDetail: GetEventDetailUseCase,
    private readonly compare: CompareUseCase,
    private readonly report: GenerateReportUseCase,
    private readonly getSettings: GetDashboardSettingsUseCase,
    private readonly updateSettings: UpdateDashboardSettingsUseCase,
    private readonly getFilters: GetDashboardFiltersUseCase,
    @Inject(PERMISSOES_USUARIO_PORT)
    private readonly permissions: PermissoesUsuarioPort,
  ) {}

  @Get('overview')
  @ApiOperation({ summary: 'Consultar o painel de indicadores' })
  @ApiResponse({ status: 200, description: 'Painel calculado' })
  async getOverview(
    @CurrentUser() user: AuthenticatedUser | null,
    @Query() query: OverviewQuery,
  ): Promise<DashboardOverview> {
    const actor = await this.toActor(user);
    const { trigger, comparePreviousYear, ...filter } = query;
    return this.overview.execute({
      actor,
      filter,
      trigger,
      comparePreviousYear,
    });
  }

  @Get('filters')
  @ApiOperation({ summary: 'Listar opções de filtro do painel' })
  async getFilterOptions(
    @CurrentUser() user: AuthenticatedUser | null,
  ): Promise<DashboardFilterOptions> {
    return this.getFilters.execute({
      actor: await this.toActor(user),
    });
  }

  @Get('profile')
  @ApiOperation({ summary: 'Consultar o perfil demográfico do público' })
  async getProfile(
    @CurrentUser() user: AuthenticatedUser | null,
    @Query() query: DashboardFilterQuery,
  ): Promise<DashboardProfile> {
    return this.profile.execute({
      actor: await this.toActor(user),
      filter: query,
    });
  }

  @Get('accessibility')
  @ApiOperation({ summary: 'Consultar os indicadores de acessibilidade' })
  async getAccessibility(
    @CurrentUser() user: AuthenticatedUser | null,
    @Query() query: DashboardFilterQuery,
  ): Promise<AccessibilityIndicator> {
    return this.accessibility.execute({
      actor: await this.toActor(user),
      filter: query,
    });
  }

  @Get('retention')
  @ApiOperation({ summary: 'Consultar os indicadores de retenção' })
  async getRetention(
    @CurrentUser() user: AuthenticatedUser | null,
    @Query() query: DashboardFilterQuery,
  ): Promise<RetentionIndicator> {
    return this.retention.execute({
      actor: await this.toActor(user),
      filter: query,
    });
  }

  @Get('events')
  @ApiOperation({ summary: 'Listar eventos com ocupação e faixa predominante' })
  async getEvents(
    @CurrentUser() user: AuthenticatedUser | null,
    @Query() query: ListEventsQuery,
  ): Promise<PageResult<EventOccupancy>> {
    const actor = await this.toActor(user);
    const { sortBy, sortDir, page, pageSize, ...filter } = query;
    return this.listEvents.execute({
      actor,
      filter,
      sortBy,
      sortDir,
      page,
      pageSize,
    });
  }

  @Get('events/:eventId')
  @ApiOperation({ summary: 'Consultar o detalhe de um evento' })
  @ApiParam({ name: 'eventId' })
  async getEventDetail(
    @CurrentUser() user: AuthenticatedUser | null,
    @Param('eventId') eventId: string,
    @Query() query: DashboardFilterQuery,
  ): Promise<EventDetail> {
    return this.eventDetail.execute({
      actor: await this.toActor(user),
      eventId,
      filter: query,
    });
  }

  @Post('comparisons')
  @ApiOperation({ summary: 'Comparar eventos, categorias ou períodos' })
  async compareItems(
    @CurrentUser() user: AuthenticatedUser | null,
    @Query() query: DashboardFilterQuery,
    @Body() body: CreateComparisonBody,
  ): Promise<ComparisonResult> {
    return this.compare.execute({
      actor: await this.toActor(user),
      filter: query,
      request: {
        kind: body.kind,
        items: body.items,
      },
    });
  }

  @Post('reports')
  @ApiOperation({ summary: 'Gerar o relatório analítico' })
  async generateReport(
    @CurrentUser() user: AuthenticatedUser | null,
    @Body() body: GenerateReportBody,
  ): Promise<AnalyticalReport> {
    const request: ReportRequest = {
      startDate: body.startDate ?? '',
      endDate: body.endDate ?? '',
      categoryId: body.categoryId,
      eventId: body.eventId,
      comparePeriod: body.comparePeriod,
    };
    return this.report.execute({
      actor: await this.toActor(user),
      request,
    });
  }

  @Get('settings')
  @ApiOperation({ summary: 'Consultar as configurações do painel' })
  async getDashboardSettings(
    @CurrentUser() user: AuthenticatedUser | null,
  ): Promise<DashboardSettingsDto> {
    return this.getSettings.execute({
      actor: await this.toActor(user),
    });
  }

  @Put('settings')
  @ApiOperation({ summary: 'Atualizar período padrão e janela de retenção' })
  async updateDashboardSettings(
    @CurrentUser() user: AuthenticatedUser | null,
    @Body() body: UpdateDashboardSettingsBody,
  ): Promise<DashboardSettingsDto> {
    return this.updateSettings.execute({
      actor: await this.toActor(user),
      settings: body,
    });
  }

  private async toActor(user: AuthenticatedUser | null): Promise<Actor> {
    if (!user) {
      throw new UnauthorizedException();
    }
    return {
      userId: user.id,
      name: user.nome,
      roles: await this.permissions.obterRolesEfetivas(user.id),
    };
  }
}
