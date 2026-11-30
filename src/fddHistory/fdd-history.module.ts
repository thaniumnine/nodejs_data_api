import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { FddHistoryService } from './fdd-history.service';
import { FddHistoryController } from './fdd-history.controller';
import { OrganisationModule } from '../organisations/organisations.module';
import { DeviceIdentifierModule } from '../deviceIdentifier/device-identifier.module';
import { AuditLogModule } from '../auditLogs/audit-log.module';


@Module({
  imports: [AuthModule,OrganisationModule,DeviceIdentifierModule, AuditLogModule],
  controllers: [FddHistoryController],
  providers: [FddHistoryService],
  exports: [FddHistoryService]
})
export class FddHistoryModule { }
