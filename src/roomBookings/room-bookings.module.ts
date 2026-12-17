import { Module } from '@nestjs/common';

import { AuthModule } from '../auth/auth.module';
import { AuditLogModule } from '../auditLogs/audit-log.module';

import { RoomBookingsController } from './room-bookings.controller';
import { RoomBookingsService } from './room-bookings.service';

@Module({
    imports: [AuthModule, AuditLogModule],
    controllers: [RoomBookingsController,],
    providers: [RoomBookingsService],
    exports: [RoomBookingsService],
})
export class RoomBookingsModule {}