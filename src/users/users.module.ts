import { Module } from '@nestjs/common';
import { UsersService } from './users.service';
import { AuditLogModule } from '../auditLogs/audit-log.module';

@Module({
  imports: [AuditLogModule],
  providers: [UsersService],
  exports: [UsersService]
})
export class UsersModule { }
