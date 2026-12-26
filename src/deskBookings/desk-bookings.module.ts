import { Module } from '@nestjs/common';

import { AuthModule } from '../auth/auth.module';
import { AuditLogModule } from '../auditLogs/audit-log.module';

import { DeskBookingsController } from './desk-bookings.controller';
import { DeskBookingsService } from './desk-bookings.service';

@Module({
    imports: [AuthModule, AuditLogModule],
    controllers: [DeskBookingsController,],
    providers: [DeskBookingsService],
    exports: [DeskBookingsService],
})
export class DeskBookingsModule {}