import { Module } from '@nestjs/common';
import { resolve } from 'path';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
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
import { IngressosModule } from './ingressos/ingressos.module';
import { TvModule } from './tv/tv.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { TransactionModule } from './common/transaction/transaction.module';
import { PublicadorDeMapaModule } from './common/events/publicador-de-mapa.module';
import { APP_FILTER, APP_PIPE } from '@nestjs/core';
import { EventoModule } from './evento/evento.module';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { AppValidationPipe } from './common/pipes/app-validation.pipe';
import { CepModule } from './common/cep/cep.module';
import { EspectadoresModule } from './espectadores/espectadores.module';
import { OrganizadoresModule } from './organizadores/organizadores.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: [
        resolve(process.cwd(), '.env'),
        resolve(process.cwd(), '../../.env'),
      ],
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const isTest = configService.get<string>('NODE_ENV') === 'test';

        return {
          ...dataSourceOptions,
          host: configService.get<string>('DB_HOST') ?? '127.0.0.1',
          port: Number(configService.get<string>('DB_PORT') ?? 5432),
          username: configService.get<string>('DB_USER') ?? 'postgres',
          password: configService.get<string>('DB_PASSWORD') ?? '',
          database: isTest
            ? (configService.get<string>('DB_NAME_TEST') ??
              'ticket_cultural_test')
            : (configService.get<string>('DB_NAME') ?? 'ticket_cultural'),
        };
      },
    }),
    AuditoriaLogModule,
    PermissionsModule,
    CrudModule,
    CepModule,
    EspectadoresModule,
    PerfisModule,
    AssentosModule,
    IngressosModule,
    TvModule,
    DashboardModule,
    EventoModule,
    OrganizadoresModule,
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
