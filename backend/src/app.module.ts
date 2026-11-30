import { Controller, Get, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AdminModule } from './admin/admin.module';
import { AiTriageModule } from './ai-triage/ai-triage.module';
import { AppointmentsModule } from './appointments/appointments.module';
import { AuthModule } from './auth/auth.module';
import { BillingModule } from './billing/billing.module';
import { ClinicsModule } from './clinics/clinics.module';
import { GatewayModule } from './gateway/gateway.module';
import { PatientPortalModule } from './patient-portal/patient-portal.module';
import { PrescriptionsModule } from './prescriptions/prescriptions.module';
import { PrismaModule } from './prisma/prisma.module';
import { StorageModule } from './storage/storage.module';
import { WhatsAppModule } from './whatsapp/whatsapp.module';

@Controller('health')
export class HealthController {
  @Get()
  check() {
    return { status: 'ok', service: 'illajwala-api', timestamp: new Date().toISOString() };
  }
}

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    StorageModule,
    WhatsAppModule,
    GatewayModule,
    AuthModule,
    AdminModule,
    ClinicsModule,
    AppointmentsModule,
    BillingModule,
    PrescriptionsModule,
    PatientPortalModule,
    AiTriageModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
