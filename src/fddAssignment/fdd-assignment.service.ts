import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { FddAssignmentName, FddHistoryName } from '../database/db.types';
import { OrganisationService } from '../organisations/organisations.service';
import { quoteIdentifier } from '../common/sql/identifiers';
import { AuditLogService } from '../auditLogs/audit-log.service';
import { sql } from 'kysely';

const FDD_ASSIGNMENT_TABLE_NAME = 'sim_fdd_assignment';
const FDD_HISTORY_TABLE_NAME = 'sim_fdd_history';

export type FddAssignmentRecord = {
  id: string;
  fdd_history_id: string;
  timestamp: Date;
  firebase_user_id: string;
};

@Injectable()
export class FddAssignmentService {
  constructor(
    private readonly database: DatabaseService,
    private readonly organisationService: OrganisationService,
    private readonly auditLogService: AuditLogService,
  ) { }


  async createAssignment(
    organisation: string,
    fddHistoryId: string,
    firebaseUserId: string,
    actorUserId: string, //actorUseId is the user making the assignment
  ) {
    const metadata =
      await this.organisationService
        .queryOrganisationMetadata(organisation);

    return this.database.db.transaction().execute(async trx => {

      // Use the same organisation lock as the scheduler.
      await sql`
      SELECT pg_advisory_xact_lock(
        hashtext('schedule-rescheduling'),
        hashtext(${String(metadata.id)})
      )
    `.execute(trx);

      // Verify the finding belongs to this organisation.
      const historyRecord = await sql<{ id: string }>`
      SELECT h.id::text AS id
      FROM public.sim_fdd_history h
      JOIN public.sim_device_identifier di
        ON di.id = h.device_ref_id
      WHERE h.id = ${fddHistoryId}
        AND di.org_ref_id = ${metadata.id}
    `.execute(trx);

    // Create assignment linked to the history record
    return this.database.db.transaction().execute(async (trx) => {
      const assignment = await trx
        .insertInto(assignmentTableName)
      if (!historyRecord.rows[0]) {
        throw new NotFoundException(
          `FDD record '${fddHistoryId}' not found`
        );
      }

      // Check whether the finding already has a booking.
      const scheduled = await sql`
      SELECT s.id
      FROM public.schedule_entries s
      JOIN public.task_entries te
        ON te.task_id = s.task_id
      JOIN public.sim_fdd_assignment a
        ON a.id = te.assignment_id
      WHERE a.fdd_history_id = ${fddHistoryId}
        AND s.status <> 'Cancelled'
      LIMIT 1
    `.execute(trx);

      if (scheduled.rows.length > 0) {
        throw new ConflictException(
          'This finding is already scheduled. ' +
          'Reassign it through Team Calendar.'
        );
      }

      // Normal assignment for unscheduled findings.
      return trx
        .insertInto(FDD_ASSIGNMENT_TABLE_NAME)
        .values({
          fdd_history_id: fddHistoryId,
          firebase_user_id: firebaseUserId
        })
        .returning([
          'id',
          'fdd_history_id',
          'timestamp',
          'firebase_user_id'
        ])
        .executeTakeFirstOrThrow();

      await this.auditLogService.record(trx, {
        userId: actorUserId,
        orgRefId: String(metadata.id),
        action: 'CREATE_FDD_ASSIGNMENT',
        actionInfo: {
          http_method: 'POST',
          assignment_id: String(assignment.id),
          fdd_history_id: fddHistoryId,
          firebase_user_id: firebaseUserId
        }
      });

      return assignment;
    });
  }




  async listAssignments(
    organisation: string,
    fddHistoryId: string
  ) {
    const metadata =
      await this.organisationService.queryOrganisationMetadata(organisation);

    const historyTableName = FDD_HISTORY_TABLE_NAME;
    const assignmentTableName = FDD_ASSIGNMENT_TABLE_NAME;

    // Confirm the history record belongs to the organisation
    const exists = await this.database.query<{ id: string }>(
      `SELECT dc.id
     FROM ${quoteIdentifier(historyTableName)} dc
     JOIN sim_device_identifier di
       ON dc.device_ref_id = di.id
     WHERE di.org_ref_id = $2
       AND dc.id = $1`,
      [fddHistoryId, metadata.id],
    );

    if (!exists.rows[0]) {
      throw new NotFoundException(
        `FDD record '${fddHistoryId}' not found`
      );
    }

    // Retrieve assignments for this history record
    const result = await this.database.query<FddAssignmentRecord>(
      `SELECT id, fdd_history_id, timestamp, firebase_user_id
     FROM ${quoteIdentifier(assignmentTableName)}
     WHERE fdd_history_id = $1
     ORDER BY timestamp DESC, id DESC`,
      [fddHistoryId],
    );

    return {
      records: result.rows,
      count: result.rowCount
    };
  }


  async listUnscheduledAssignments(
    organisation: string,
    firebaseUserId: string,
  ) {
    const metadata =
      await this.organisationService.queryOrganisationMetadata(organisation);

    const result = await this.database.query<{
      fdd_history_id: string;
      assignment_id: string;
      firebase_user_id: string;
      rule_id: string;
      room: string;
      building: string;
      level: string;
      device_id: string;
    }>(
      `
        WITH latest_assignments AS (
            SELECT DISTINCT ON (fdd_history_id)
                id,
                fdd_history_id,
                firebase_user_id
            FROM public.sim_fdd_assignment
            ORDER BY fdd_history_id, timestamp DESC, id DESC
        )
        SELECT
            h.id::text AS fdd_history_id,
            a.id::text AS assignment_id,
            a.firebase_user_id,
            h.rule_id,
            h.room,
            di.building,
            di.level,
            di.device_id
        FROM public.sim_fdd_history h
        JOIN public.sim_device_identifier di
            ON di.id = h.device_ref_id
        JOIN latest_assignments a
            ON a.fdd_history_id = h.id
        WHERE di.org_ref_id = $1
          AND a.firebase_user_id = $2
          AND h.closed = FALSE
          AND NOT EXISTS (
              SELECT 1
              FROM public.sim_fdd_assignment previous_a
              JOIN public.task_entries te
                  ON te.assignment_id = previous_a.id
              JOIN public.schedule_entries s
                  ON s.task_id = te.task_id
              WHERE previous_a.fdd_history_id = h.id
                AND s.status != 'Cancelled'
          )
        ORDER BY h.id DESC
        `,
      [metadata.id, firebaseUserId],
    );

    return {
      records: result.rows,
      count: result.rows.length,
    };
  }



}
