import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { MailerModule } from './mailer/mailer.module';
import { dataSourceOptions } from './database/data-source';
import { SeedService } from './database/seed/seed.service';
import { PermissionsModule } from './auth/permissions/permissions.module';
import { AuditoriaModule as AuditoriaLogModule } from './auditoria/auditoria.module';
import { CrudModule } from './common/crud/crud.module';
import { PerfisModule } from './perfis/perfis.module';
import { AssentosModule } from './assentos/assentos.module';
import { TvModule } from './tv/tv.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { TransactionModule } from './common/transaction/transaction.module';
import { PublicadorDeMapaModule } from './common/events/publicador-de-mapa.module';
import { APP_FILTER, APP_PIPE } from '@nestjs/core';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { AppValidationPipe } from './common/pipes/app-validation.pipe';
import { CepModule } from './common/cep/cep.module';
import { EspectadoresModule } from './espectadores/espectadores.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    TypeOrmModule.forRoot(dataSourceOptions),
    AuditoriaLogModule,
    PermissionsModule,
    CrudModule,
    CepModule,
    EspectadoresModule,
    PerfisModule,
    AssentosModule,
    TvModule,
    DashboardModule,
    UsersModule,
    AuthModule,
    MailerModule,
    TransactionModule,
    PublicadorDeMapaModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    SeedService,
    {
      provide: APP_FILTER,
      useClass: AllExceptionsFilter,
    },
    {
      provide: APP_PIPE,
      useClass: AppValidationPipe,
    },
  ],
})
export class AppModule {}
