import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { OrganisationModule } from '../organisations/organisations.module';
import { FddCommentController } from './fdd-comment.controller';
import { FddCommentService } from './fdd-comment.service';
import { AuditLogModule } from '../auditLogs/audit-log.module';

@Module({
  imports: [AuthModule, OrganisationModule, AuditLogModule],
  controllers: [FddCommentController],
  providers: [FddCommentService],
})
export class FddCommentModule {}
