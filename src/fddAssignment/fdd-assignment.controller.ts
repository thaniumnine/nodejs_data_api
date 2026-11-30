import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { z } from 'zod';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { FddAssignmentService } from './fdd-assignment.service';
import { OrganisationAccessGuard } from '../auth/organisation-access.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthenticatedUser } from '../common/types/authenticated-user.type';

const fddHistoryIdSchema = z.string().refine(
  (id) => /^[1-9]\d*$/.test(id) && BigInt(id) <= 9223372036854775807n,
  'FDD record ID must be a positive BIGINT',
);
const createAssignmentSchema = z.object({
  firebase_user_id: z.string().trim().min(1),
}).strict();

type CreateAssignmentBody = z.infer<typeof createAssignmentSchema>;

@UseGuards(JwtAuthGuard, OrganisationAccessGuard)
@Controller('organisations/:organisation/fdd/:fdd_history_id/assignments')
export class FddAssignmentController {
  constructor(private readonly assignmentService: FddAssignmentService) { }

  @Post()
  createAssignment(
    @Param('organisation') organisation: string,
    @Param('fdd_history_id', new ZodValidationPipe(fddHistoryIdSchema))
    fddHistoryId: string,
    @Body(new ZodValidationPipe(createAssignmentSchema))
    body: CreateAssignmentBody,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.assignmentService.createAssignment(
      organisation,
      fddHistoryId,
      body.firebase_user_id,
      user.id
    );
  }

  @Get()
  listAssignments(
    @Param('organisation') organisation: string,
    @Param('fdd_history_id', new ZodValidationPipe(fddHistoryIdSchema))
    fddHistoryId: string,
  ) {
    return this.assignmentService.listAssignments(
      organisation,
      fddHistoryId
    );
  }

}

@UseGuards(JwtAuthGuard, OrganisationAccessGuard)
@Controller('organisations/:organisation/fdd')
export class FddUnscheduledController {
    constructor(
        private readonly assignmentService: FddAssignmentService,
    ) {}

    @Get('unscheduled')
    listUnscheduled(
        @Param('organisation') organisation: string,
        @Query(
            'firebase_user_id',
            new ZodValidationPipe(z.string().trim().min(1)),
        )
        firebaseUserId: string,
    ) {
        return this.assignmentService.listUnscheduledAssignments(
            organisation,
            firebaseUserId,
        );
    }
}