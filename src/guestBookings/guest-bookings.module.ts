import { Module } from '@nestjs/common';

import { AuthModule } from '../auth/auth.module';
import { AuditLogModule } from '../auditLogs/audit-log.module';

import { GuestBookingsController } from './guest-bookings.controller';
import { GuestBookingService } from './guest-bookings.service';

@Module({
    imports: [
        AuthModule,
        AuditLogModule,
    ],
    controllers: [
        GuestBookingsController,
    ],
    providers: [
        GuestBookingService,
    ],
    exports: [
        GuestBookingService,
    ],
})
export class GuestBookingsModule {}