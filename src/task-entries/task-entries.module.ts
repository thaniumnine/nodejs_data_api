import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { OrganisationModule } from '../organisations/organisations.module';
import { TaskEntriesController } from './task-entries.controller';
import { TaskEntriesService } from './task-entries.service';
import { AuditLogModule } from '../auditLogs/audit-log.module';

@Module({
  imports: [AuthModule, OrganisationModule, AuditLogModule],
  controllers: [TaskEntriesController],
  providers: [TaskEntriesService],
  exports: [TaskEntriesService],
})
export class TaskEntriesModule {}