import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { FddAssignmentName, FddCommentName } from '../database/db.types';
import { OrganisationService } from '../organisations/organisations.service';
import { quoteIdentifier } from '../common/sql/identifiers';
import { AuditLogService } from '../auditLogs/audit-log.service';

const FDD_ASSIGNMENT_TABLE_NAME = 'sim_fdd_assignment';
const FDD_COMMENT_TABLE_NAME = 'sim_fdd_comment';

export type FddCommentRecord = {
  id: string;
  fdd_assignment_id: string;
  timestamp: Date;
  comment: string;
  firebase_user_id: string | null;
  remaining_minutes: number | null;
  minutes_worked: number | null;
};

@Injectable()
export class FddCommentService {
  constructor(
    private readonly database: DatabaseService,
    private readonly organisationService: OrganisationService,
    private readonly auditLogService: AuditLogService,
  ) { }


  async createComment(
    organisation: string,
    assignmentId: string,
    comment: string,
    firebaseUserId: string,
    actorUserId: string,
    remainingMinutes?: number,
    minutesWorked?: number,
  ) {
    const metadata =
      await this.organisationService.queryOrganisationMetadata(organisation);

    const assignmentTableName = FDD_ASSIGNMENT_TABLE_NAME;
    const commentTableName = FDD_COMMENT_TABLE_NAME;

    // Ensure the assignment belongs to the organisation
    await this.requireAssignment(
      assignmentTableName,
      assignmentId,
      metadata.id
    );

    // Create comment linked to the assignment
    return this.database.db.transaction().execute(async (trx) => {
      const created = await trx
        .insertInto(commentTableName)
        .values({
          fdd_assignment_id: assignmentId,
          comment,
          firebase_user_id: firebaseUserId,
          remaining_minutes: remainingMinutes ?? null,
          minutes_worked: minutesWorked ?? null
        })
        .returning([
          'id',
          'fdd_assignment_id',
          'timestamp',
          'comment',
          'firebase_user_id',
          'remaining_minutes',
          'minutes_worked'
        ])
        .executeTakeFirstOrThrow();

      await this.auditLogService.record(trx, {
        userId: actorUserId,
        orgRefId: String(metadata.id),
        action: 'CREATE_FDD_COMMENT',
        actionInfo: {
          http_method: 'POST',
          comment_id: String(created.id),
          assignment_id: assignmentId
        }
      });

      return created;
    });

  }



  async listComments(
    organisation: string,
    assignmentId: string
  ) {
    const metadata =
      await this.organisationService.queryOrganisationMetadata(organisation);

    const assignmentTableName = FDD_ASSIGNMENT_TABLE_NAME;
    const commentTableName = FDD_COMMENT_TABLE_NAME;

    // Confirm the assignment belongs to the organisation
    await this.requireAssignment(
      assignmentTableName,
      assignmentId,
      metadata.id
    );

    // Fetch comments for this assignment
    const result = await this.database.query<FddCommentRecord>(
      `SELECT id, fdd_assignment_id, timestamp, comment, firebase_user_id, remaining_minutes, minutes_worked
     FROM ${quoteIdentifier(commentTableName)}
     WHERE fdd_assignment_id = $1
     ORDER BY timestamp ASC, id ASC`,
      [assignmentId],
    );

    return {
      records: result.rows,
      count: result.rowCount
    };
  }



  private async requireAssignment(
    assignmentTableName: FddAssignmentName,
    assignmentId: string,
    metadataId: number
  ) {
    const result = await this.database.query<{ id: string }>(
      `SELECT a.id
     FROM ${quoteIdentifier(assignmentTableName)} a
     JOIN sim_fdd_history h
       ON a.fdd_history_id = h.id
     JOIN sim_device_identifier di
       ON h.device_ref_id = di.id
     WHERE a.id = $1
       AND di.org_ref_id = $2`,
      [assignmentId, metadataId],
    );

    if (!result.rows[0]) {
      throw new NotFoundException(
        `Assignment '${assignmentId}' not found`
      );
    }
  }



}

// node -e "require('dotenv').config(); const fs=require('fs'); const {Pool}=require('pg'); const pool=new Pool({connectionString:process.env.DATABASE_URL,ssl:{rejectUnauthorized:false}}); (async()=>{const client=await pool.connect(); try { await client.query('BEGIN'); await client.query(fs.readFileSync('migrations/simmtronics_comment.sql','utf8')); await client.query('COMMIT'); console.log('Created sim_fdd_comment'); } catch(error) { await client.query('ROLLBACK'); console.error(error.message); process.exitCode=1; } finally { client.release(); await pool.end(); } })();"