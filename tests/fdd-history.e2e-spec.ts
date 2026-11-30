import { DatabaseService } from '../src/database/database.service';
import { OrganisationService } from '../src/organisations/organisations.service';
import { DeviceIdentifierService } from '../src/deviceIdentifier/device-identifier.service';
import { FddHistoryService } from '../src/fddHistory/fdd-history.service';
import { AuditLogService } from '../src/auditLogs/audit-log.service';

describe('FDD History Service - mocked tests', () => {
    let service: FddHistoryService;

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

    let organisationService: {
        queryOrganisationMetadata: jest.Mock;
    };

    let identifierService: {
        createDeviceIdentifier: jest.Mock;
        findDeviceIdentifier: jest.Mock;
    };

    let insertQuery: {
        values: jest.Mock;
        execute: jest.Mock;
        returning: jest.Mock;
    };

    beforeEach(() => {
        insertQuery = {
            values: jest.fn().mockReturnThis(),
            returning: jest.fn().mockReturnThis(),
            execute: jest.fn().mockResolvedValue([
                { id: '15' },
                { id: '16' },
            ]),
        };

        const trx = {
            insertInto: jest.fn(() => insertQuery),
        };

        database = {
            query: jest.fn(),
            db: {
                ...trx,
                transaction: jest.fn().mockReturnValue({
                    execute: jest.fn(
                        async (
                            callback: (transaction: typeof trx) => Promise<unknown>
                        ) => callback(trx)
                    ),
                }),
            },
        };

        organisationService = {
            queryOrganisationMetadata: jest.fn().mockResolvedValue({
                id: 7,
            }),
        };

        identifierService = {
            createDeviceIdentifier: jest.fn().mockResolvedValue({
                id: '101',
            }),
            findDeviceIdentifier: jest.fn().mockResolvedValue(null),
        };

        auditLogService = {
            record: jest.fn().mockResolvedValue(undefined),
        };

        service = new FddHistoryService(
            database as unknown as DatabaseService,
            organisationService as unknown as OrganisationService,
            identifierService as unknown as DeviceIdentifierService,
            auditLogService as unknown as AuditLogService,
        );
    });

    it('creates multiple FDD history records for a device', async () => {
        await service.createFddHistoryData(
            {
                items: [
                    {
                        timestamp: '1970-01-01T09:00:00.000Z',
                        room: 'Plant Room',
                        ruleId: 'RULE_A',
                    },
                    {
                        timestamp: '1970-01-02T09:00:00.000Z',
                        room: 'Plant Room',
                        ruleId: 'RULE_B',
                    },
                ],
            },
            'simmtronic',
            'GB-LON-TEST',
            'level-01',
            'QSE-TEST',
            actorUserId,
        );

        expect(
            organisationService.queryOrganisationMetadata
        ).toHaveBeenCalledWith('simmtronic');

        expect(
            identifierService.createDeviceIdentifier
        ).toHaveBeenCalledWith(
            'simmtronic',
            'GB-LON-TEST',
            'level-01',
            'QSE-TEST',
        );

        expect(database.db.transaction).toHaveBeenCalledTimes(1);

        expect(database.db.insertInto).toHaveBeenCalledWith(
            'sim_fdd_history'
        );

        expect(insertQuery.values).toHaveBeenCalledWith([
            {
                device_ref_id: '101',
                timestamp: new Date('1970-01-01T09:00:00.000Z'),
                closed: false,
                room: 'Plant Room',
                rule_id: 'RULE_A',
            },
            {
                device_ref_id: '101',
                timestamp: new Date('1970-01-02T09:00:00.000Z'),
                closed: false,
                room: 'Plant Room',
                rule_id: 'RULE_B',
            },
        ]);

        expect(insertQuery.returning).toHaveBeenCalledWith('id');
        expect(insertQuery.execute).toHaveBeenCalledTimes(1);

        expect(auditLogService.record).toHaveBeenCalledTimes(1);

        expect(auditLogService.record).toHaveBeenCalledWith(
            expect.anything(),
            expect.objectContaining({
                userId: actorUserId,
                orgRefId: '7',
                action: 'CREATE_FDD_HISTORY',
                actionInfo: expect.objectContaining({
                    records_created: 2,
                    fdd_history_ids: ['15', '16'],
                }),
            }),
        );
    });

    it('uses an existing identifier when creation returns nothing', async () => {
        identifierService.createDeviceIdentifier
            .mockResolvedValueOnce(null);

        identifierService.findDeviceIdentifier
            .mockResolvedValueOnce({ id: '202' });

        insertQuery.execute.mockResolvedValueOnce([
            { id: '15' },
        ]);

        await service.createFddHistoryData(
            {
                items: [
                    {
                        timestamp: '1970-01-01T09:00:00.000Z',
                        room: 'Room 2',
                        ruleId: 'RULE_C',
                    },
                ],
            },
            'simmtronic',
            'GB-LON-TEST',
            'level-01',
            'QSE-TEST',
            actorUserId,
        );

        expect(
            identifierService.findDeviceIdentifier
        ).toHaveBeenCalledWith(
            'simmtronic',
            'GB-LON-TEST',
            'level-01',
            'QSE-TEST',
        );

        expect(insertQuery.values).toHaveBeenCalledWith([
            expect.objectContaining({
                device_ref_id: '202',
                rule_id: 'RULE_C',
            }),
        ]);

        expect(auditLogService.record).toHaveBeenCalledWith(
            expect.anything(),
            expect.objectContaining({
                action: 'CREATE_FDD_HISTORY',
                actionInfo: expect.objectContaining({
                    device_ref_id: '202',
                    records_created: 1,
                    fdd_history_ids: ['15'],
                }),
            }),
        );
    });

    it('does not insert history when the identifier cannot be found', async () => {
        identifierService.createDeviceIdentifier
            .mockResolvedValueOnce(null);

        identifierService.findDeviceIdentifier
            .mockResolvedValueOnce(null);

        await service.createFddHistoryData(
            {
                items: [
                    {
                        timestamp: '1970-01-01T09:00:00.000Z',
                        room: 'Room 1',
                        ruleId: 'RULE_A',
                    },
                ],
            },
            'simmtronic',
            'GB-LON-TEST',
            'level-01',
            'QSE-TEST',
            actorUserId,
        );

        expect(database.db.insertInto).not.toHaveBeenCalled();
        expect(database.db.transaction).not.toHaveBeenCalled();
        expect(auditLogService.record).not.toHaveBeenCalled();
    });

    it('does not insert records for an empty list', async () => {
        await service.createFddHistoryData(
            { items: [] },
            'simmtronic',
            'GB-LON-TEST',
            'level-01',
            'QSE-TEST',
            actorUserId,
        );

        expect(database.db.insertInto).not.toHaveBeenCalled();
        expect(database.db.transaction).not.toHaveBeenCalled();
        expect(auditLogService.record).not.toHaveBeenCalled();
    });

    it('lists FDD history scoped to the organisation', async () => {
        const records = [
            {
                fdd_history_id: '15',
                rule_id: 'RULE_A',
                device_id: 'QSE-TEST',
            },
        ];

        database.query.mockResolvedValueOnce({
            rows: records,
            rowCount: 1,
        });

        const result = await service.queryAllFddHistoryData(
            'simmtronic'
        );

        expect(result).toEqual({
            records,
            count: 1,
        });

        expect(database.query).toHaveBeenCalledWith(
            expect.stringContaining('di.org_ref_id = $1'),
            [7],
        );

        expect(auditLogService.record).not.toHaveBeenCalled();
    });
});