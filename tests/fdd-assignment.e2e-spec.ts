import { ConflictException, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../src/database/database.service';
import { OrganisationService } from '../src/organisations/organisations.service';
import { FddAssignmentService } from '../src/fddAssignment/fdd-assignment.service';
import { AuditLogService } from '../src/auditLogs/audit-log.service';

// Mock Kysely raw SQL execution without accessing the database.
jest.mock('kysely', () => {
    const actual = jest.requireActual('kysely');

    return {
        ...actual,
        sql: Object.assign(
            (strings: TemplateStringsArray, ...parameters: unknown[]) => ({
                execute: (trx: { rawQuery: jest.Mock }) =>
                    trx.rawQuery(strings.join('?'), parameters),
            }),
            actual.sql
        ),
    };
});

describe('FDD Assignment Service - mocked tests', () => {
    let service: FddAssignmentService;

    let database: {
        query: jest.Mock;
        db: {
            insertInto: jest.Mock;
            transaction: jest.Mock;
        };
    };

    let auditLogService: {
        record: jest.Mock;
    };

    const actorUserId = '00000000-0000-4000-8000-000000000001';
    let trx: {
        rawQuery: jest.Mock;
        insertInto: jest.Mock;
    };

    let insertQuery: {
        values: jest.Mock;
        returning: jest.Mock;
        executeTakeFirstOrThrow: jest.Mock;
    };

    beforeEach(() => {
        insertQuery = {
            values: jest.fn().mockReturnThis(),
            returning: jest.fn().mockReturnThis(),
            executeTakeFirstOrThrow: jest.fn().mockResolvedValue({
                id: '20',
                fdd_history_id: '10',
                firebase_user_id: 'engineer-1',
            }),
        };

        const trx = {
            insertInto: jest.fn(() => insertQuery),
        };

        database = {
            query: jest.fn().mockResolvedValue({
                rows: [{ id: '10' }],
                rowCount: 1
            }),
            db: {
                ...trx,
                transaction: jest.fn().mockReturnValue({
                    execute: jest.fn(
                        async (callback: (transaction: typeof trx) => Promise<unknown>) =>
                            callback(trx)
                    ),
                }),
            },
        };

        auditLogService = {
            record: jest.fn().mockResolvedValue(undefined),
        trx = {
            rawQuery: jest.fn(),
            insertInto: jest.fn(() => insertQuery),
        };

        // Mock the three SQL queries within createAssignment.
        trx.rawQuery
            .mockResolvedValueOnce({ rows: [] }) // Advisory lock
            .mockResolvedValueOnce({ rows: [{ id: '10' }] }) // Finding
            .mockResolvedValueOnce({ rows: [] }); // No existing bookings

        database = {
            query: jest.fn().mockResolvedValue({
                rows: [{ id: '10' }],
                rowCount: 1,
            }),
            db: {
                transaction: jest.fn(() => ({
                    execute: async (
                        callback: (transaction: typeof trx) => Promise<unknown>
                    ) => callback(trx),
                })),
            },
        };

        const organisationService = {
            queryOrganisationMetadata: jest.fn().mockResolvedValue({
                id: 7,
            }),
        };

        service = new FddAssignmentService(
            database as unknown as DatabaseService,
            organisationService as unknown as OrganisationService,
            auditLogService as unknown as AuditLogService,
        );
    });

    it('creates an assignment when the FDD finding belongs to the organisation', async () => {
        const result = await service.createAssignment('simmtronic', '10', 'engineer-1', actorUserId);

        expect(database.db.transaction).toHaveBeenCalledTimes(1);

        expect(trx.rawQuery).toHaveBeenCalledWith(
            expect.stringContaining('di.org_ref_id'),
            ['10', 7],
        );

        expect(trx.insertInto).toHaveBeenCalledWith(
            'sim_fdd_assignment'
        );

        expect(insertQuery.values).toHaveBeenCalledWith({
            fdd_history_id: '10',
            firebase_user_id: 'engineer-1',
        });
        expect(result).toEqual(expect.objectContaining({ id: '20', fdd_history_id: '10' }));

        expect(auditLogService.record).toHaveBeenCalledTimes(1);

        expect(auditLogService.record).toHaveBeenCalledWith(
            expect.anything(),
            {
                userId: actorUserId,
                orgRefId: '7',
                action: 'CREATE_FDD_ASSIGNMENT',
                actionInfo: {
                    http_method: 'POST',
                    assignment_id: '20',
                    fdd_history_id: '10',
                    firebase_user_id: 'engineer-1'
                }
            }
        );
    });

    it('rejects assignment creation for a missing or foreign FDD finding', async () => {
        trx.rawQuery
            .mockReset()
            .mockResolvedValueOnce({ rows: [] })
            .mockResolvedValueOnce({ rows: [] });

        await expect(service.createAssignment('simmtronic', '999', 'engineer-1', actorUserId))
            .rejects.toThrow(NotFoundException);

        expect(database.db.insertInto).not.toHaveBeenCalled();
        expect(auditLogService.record).not.toHaveBeenCalled();
        expect(database.db.transaction).not.toHaveBeenCalled();
        await expect(
            service.createAssignment('simmtronic', '999', 'engineer-1')
        ).rejects.toThrow(NotFoundException);

        expect(trx.insertInto).not.toHaveBeenCalled();
    });

    it('rejects reassignment when the FDD finding is already scheduled', async () => {
        trx.rawQuery
            .mockReset()
            .mockResolvedValueOnce({ rows: [] })
            .mockResolvedValueOnce({ rows: [{ id: '10' }] })
            .mockResolvedValueOnce({
                rows: [{ id: 'existing-schedule-entry' }],
            });

        await expect(
            service.createAssignment('simmtronic', '10', 'engineer-2')
        ).rejects.toThrow(ConflictException);

        expect(trx.insertInto).not.toHaveBeenCalled();
    });

    it('lists assignments newest first for a valid FDD finding', async () => {
        const records = [
            {
                id: '21',
                fdd_history_id: '10',
                firebase_user_id: 'engineer-2',
            },
            {
                id: '20',
                fdd_history_id: '10',
                firebase_user_id: 'engineer-1',
            },
        ];

        database.query
            .mockResolvedValueOnce({
                rows: [{ id: '10' }],
                rowCount: 1,
            })
            .mockResolvedValueOnce({
                rows: records,
                rowCount: 2,
            });

        const result = await service.listAssignments(
            'simmtronic', '10'
        );

        expect(result).toEqual({ records, count: 2 });

        expect(database.query).toHaveBeenLastCalledWith(
            expect.stringContaining('ORDER BY timestamp DESC, id DESC'),
            ['10'],
        );
    });

    it('rejects listing assignments for an unknown FDD finding', async () => {
        database.query.mockResolvedValueOnce({
            rows: [],
            rowCount: 0,
        });

        await expect(
            service.listAssignments('simmtronic', '999')
        ).rejects.toThrow("FDD record '999' not found");

        expect(database.query).toHaveBeenCalledTimes(1);
    });

    it('returns unscheduled assignments for one engineer and organisation', async () => {
        const records = [{
            fdd_history_id: '10',
            assignment_id: '20',
            firebase_user_id: 'engineer-1',
            rule_id: 'RULE_A',
            room: 'Plant Room',
            building: 'GB-LON-TEST',
            level: 'level-01',
            device_id: 'QSE-TEST',
        }];

        database.query.mockResolvedValueOnce({
            rows: records,
            rowCount: 1,
        });

        const result = await service.listUnscheduledAssignments(
            'simmtronic', 'engineer-1'
        );

        expect(result).toEqual({ records, count: 1 });

        expect(database.query).toHaveBeenCalledWith(
            expect.stringContaining("s.status != 'Cancelled'"),
            [7, 'engineer-1'],
        );
    });

    it('returns an empty list when no unscheduled assignments exist', async () => {
        database.query.mockResolvedValueOnce({
            rows: [],
            rowCount: 0,
        });

        const result = await service.listUnscheduledAssignments(
            'simmtronic', 'engineer-1'
        );

        expect(result).toEqual({ records: [], count: 0 });
    });
});