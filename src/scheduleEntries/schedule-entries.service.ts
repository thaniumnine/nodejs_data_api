
import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import type { ScheduleEntryStatus } from '../database/db.types';
import { OrganisationService } from '../organisations/organisations.service';
import { ScheduleReschedulerService, type ScheduleTransfer } from './schedule-rescheduler.service';
import {
    DEFAULT_DAILY_CAPACITY_MINUTES
} from './schedule-duration.utils';
import { AuditLogService } from '../auditLogs/audit-log.service';
import type { JsonValue } from '../database/db.types';


const SCHEDULE_ENTRIES_TABLE_NAME = 'schedule_entries';

export type ScheduleEntryRecord = {
    id: string;
    task_id: string;
    scheduled_time: Date;
    status: ScheduleEntryStatus;
    is_locked: boolean;
    created_at: Date;
    updated_at: Date;
};

export type OrganisationScheduleEntryRecord = ScheduleEntryRecord & {
    assignments: {
        assignment_id: string;
        fdd_history_id: string;
        firebase_user_id: string;
        rule_id: string;
        room: string;
        building: string;
        level: string;
        device_id: string;
        estimated_minutes: number | null;
        estimated_hours: number | null;
    }[];
};

export type CreateScheduleEntryInput = {
    scheduled_time: string;
    status?: ScheduleEntryStatus;
    is_locked?: boolean;
    implementation_cost_gbp?: number;
};

export type UpdateScheduleEntryInput = Partial<Omit<CreateScheduleEntryInput, 'implementation_cost_gbp'>>;

const scheduleEntrySelect = `
    SELECT s.id, s.task_id::text AS task_id, s.scheduled_time,
           s.status, s.is_locked, s.created_at, s.updated_at
    FROM public.schedule_entries s
`;

@Injectable()
export class ScheduleEntriesService {
    constructor(
        private readonly database: DatabaseService,
        private readonly organisationService: OrganisationService,
        private readonly rescheduler: ScheduleReschedulerService,
        private readonly auditLogService: AuditLogService,
    ) { }

    private async requireTask(
        organisation: string,
        taskId: string,
    ): Promise<string> {
        const metadata =
            await this.organisationService.queryOrganisationMetadata(organisation);

        const result = await this.database.query<{ task_id: string }>(
            `SELECT te.task_id::text AS task_id
             FROM public.task_entries te
             JOIN public.sim_fdd_assignment a ON te.assignment_id = a.id
             JOIN public.sim_fdd_history h ON a.fdd_history_id = h.id
             JOIN public.sim_device_identifier di ON h.device_ref_id = di.id
             WHERE te.task_id = $1
             GROUP BY te.task_id
             HAVING BOOL_AND(di.org_ref_id = $2)`,
            [taskId, metadata.id],
        );

        if (!result.rows[0]) {
            throw new NotFoundException(
                `Task '${taskId}' not found in this organisation`,
            );
        }
        return String(metadata.id);
    }

    private async getScheduleEntry(
        taskId: string,
        entryId: string,
    ): Promise<ScheduleEntryRecord> {
        const result = await this.database.query<ScheduleEntryRecord>(
            `${scheduleEntrySelect}
             WHERE s.id = $1 AND s.task_id = $2`,
            [entryId, taskId],
        );

        if (!result.rows[0]) {
            throw new NotFoundException(
                `Schedule entry '${entryId}' not found`,
            );
        }

        return result.rows[0];
    }

    // POST: Create a booking for a task.
    async createScheduleEntry(
        organisation: string,
        taskId: string,
        input: CreateScheduleEntryInput,
        actorUserId: string,
    ): Promise<ScheduleEntryRecord> {

        await this.requireTask(organisation, taskId);

        const {
            implementation_cost_gbp,
            ...scheduleInput
        } = input;

        const entryId = await this.rescheduler.create(
            organisation,
            taskId,
            scheduleInput,
            actorUserId,
            implementation_cost_gbp,
        );

        return this.getScheduleEntry(taskId, entryId);
    }

    // GET: List bookings for one task.
    async listScheduleEntries(organisation: string, taskId: string) {
        await this.requireTask(organisation, taskId);

        const result = await this.database.query<ScheduleEntryRecord>(
            `${scheduleEntrySelect}
             WHERE s.task_id = $1
             ORDER BY s.scheduled_time ASC, s.created_at ASC`,
            [taskId],
        );

        return { records: result.rows, count: result.rowCount };
    }

    // GET: List all scheduled work for an organisation and date range.
    async listOrganisationScheduleEntries(
        organisation: string,
        from: string,
        to: string,
    ) {
        const metadata =
            await this.organisationService.queryOrganisationMetadata(organisation);

        const result = await this.database.query<OrganisationScheduleEntryRecord>(
            `SELECT
                s.id, s.task_id::text AS task_id, s.scheduled_time,
                s.status, s.is_locked, s.created_at, s.updated_at,
                JSONB_AGG(
                    JSONB_BUILD_OBJECT(
                        'assignment_id', a.id::text,
                        'fdd_history_id', a.fdd_history_id::text,
                        'firebase_user_id', a.firebase_user_id,
                        'rule_id', h.rule_id,
                        'room', h.room,
                        'building', di.building,
                        'level', di.level,
                        'device_id', di.device_id,
                        'estimated_minutes', h.estimated_minutes,
                        'estimated_hours', ROUND(h.estimated_minutes::numeric / 60, 2) 
                    ) ORDER BY a.id
                ) AS assignments
             FROM public.schedule_entries s
             JOIN public.task_entries te ON s.task_id = te.task_id
             JOIN public.sim_fdd_assignment a ON te.assignment_id = a.id
             JOIN public.sim_fdd_history h ON a.fdd_history_id = h.id
             JOIN public.sim_device_identifier di ON h.device_ref_id = di.id
            WHERE a.id = (
                SELECT latest.id
                FROM public.sim_fdd_assignment latest
                JOIN public.task_entries te_latest
                    ON te_latest.assignment_id = latest.id
                WHERE te_latest.task_id = te.task_id
                    AND latest.fdd_history_id = a.fdd_history_id
                ORDER BY latest.timestamp DESC, latest.id DESC
                LIMIT 1
            )
            AND s.scheduled_time >=
                ($2::date::timestamp AT TIME ZONE 'Europe/London')
               AND s.scheduled_time <
                   (($3::date + 1)::timestamp AT TIME ZONE 'Europe/London')
             GROUP BY s.id
             HAVING BOOL_AND(di.org_ref_id = $1)
             ORDER BY s.scheduled_time ASC, s.id ASC`,
            [metadata.id, from, to],
        );

        return {
            records: result.rows,
            count: result.rows.length,
            daily_capacity_minutes: DEFAULT_DAILY_CAPACITY_MINUTES,
        };
    }

    // PATCH: Move a booking or update its other fields.
    async updateScheduleEntry(
        organisation: string,
        taskId: string,
        entryId: string,
        input: UpdateScheduleEntryInput,
        actorUserId: string,
    ): Promise<ScheduleEntryRecord> {
        const orgRefId = await this.requireTask(
            organisation,
            taskId
        );

        // if scheduled time isnt changing perform a normal update
        if (input.scheduled_time !== undefined) {
            await this.rescheduler.reschedule(
                organisation,
                taskId,
                entryId,
                { ...input, scheduled_time: input.scheduled_time },
                actorUserId,
            );

            return this.getScheduleEntry(taskId, entryId);
        }

        // Unchanged: non-date PATCH updates only unlocked Planned entries.
        await this.database.db.transaction().execute(async (trx) => {
            const updated = await trx
                .updateTable(SCHEDULE_ENTRIES_TABLE_NAME)
                .set(input)
                .where('id', '=', entryId)
                .where('task_id', '=', taskId)
                .where('is_locked', '=', false)
                .where('status', '=', 'Planned')
                .returning('id')
                .executeTakeFirst();

            if (!updated) {
                throw new NotFoundException(
                    `Schedule entry '${entryId}' not found or cannot be updated`
                );
            }

            const changes: Record<string, JsonValue> = {};

            if (input.status !== undefined) {
                changes.status = input.status;
            }

            if (input.is_locked !== undefined) {
                changes.is_locked = input.is_locked;
            }

            await this.auditLogService.record(trx, {
                userId: actorUserId,
                orgRefId,
                action: 'UPDATE_SCHEDULE_ENTRY',
                actionInfo: {
                    task_id: taskId,
                    entry_id: entryId,
                    http_method: 'PATCH',
                    changes
                }
            });
        });

        return this.getScheduleEntry(taskId, entryId);
    }


    async transferScheduleEntry(
        organisation: string,
        taskId: string,
        entryId: string,
        scheduledTime: string,
        transfer: ScheduleTransfer,
        actorUserId: string,
    ): Promise<ScheduleEntryRecord> {

        await this.requireTask(organisation, taskId);

        await this.rescheduler.reschedule(
            organisation,
            taskId,
            entryId,
            { scheduled_time: scheduledTime },
            actorUserId,
            transfer,
        );

        return this.getScheduleEntry(taskId, entryId);
    }
}
