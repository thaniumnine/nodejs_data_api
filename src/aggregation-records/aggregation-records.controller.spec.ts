import { Test, TestingModule } from '@nestjs/testing';
import { AggregationRecordsService } from './aggregation-records.service';
import { AggregationRecordsController } from './aggregation-records.controller';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { OrganisationAccessGuard } from '../auth/organisation-access.guard';

describe('History Controller', () => {
    let controller: AggregationRecordsController;
    let mockAggregationService = {
        queryAggregationRecords: jest.fn(),
        createAggregationDataEvent: jest.fn(),
        deleteAggregationDataEvent: jest.fn()
    }

    const FROM = '2026-06-08T00:00:00.000Z';
    const TO = '2026-06-09T00:00:00.000Z';
    const AGG_TYPE = 'mean';
    const ORGANISATION = "Simtronics";
    const DEVICE_TYPE = "mts";
    const BUILDING = "Waterside"
    const LEVEL = "level-00"
    const PARAMS = {
        organisation: ORGANISATION,
        building: BUILDING,
        level: LEVEL,
        deviceType: DEVICE_TYPE,
    };

    beforeEach(async () => {
        jest.clearAllMocks();
        const module: TestingModule = await Test.createTestingModule({
            controllers: [AggregationRecordsController],
            providers: [{
                provide: AggregationRecordsService,
                useValue: mockAggregationService

            }
            ]
        })
            .overrideGuard(JwtAuthGuard)
            .useValue({
                canActivate: jest.fn(() => true),
            })
            .overrideGuard(OrganisationAccessGuard)
            .useValue({
                canActivate: jest.fn(() => true),
            })
            .compile();

        controller = module.get<AggregationRecordsController>(AggregationRecordsController);
    });

    it('should be defined', () => {
        expect(controller).toBeDefined();
    });

    test('queryAggregationData', async () => {
        const mockAggregationQueryResults = {
            "records": [
                {
                    "payload": {
                        "illuminance_sensor": null,
                        "last_week_total_occupancy": null,
                        "motion_event": null,
                        "this_week_cumulative_occupancy": null
                    },
                    "device_id": "MTS-00001",
                    "event_timestamp": "2026-05-12T00:00:00.000Z"
                }]
        }

        const query = {
            from: FROM,
            to: TO,
            aggType: AGG_TYPE
        }


        mockAggregationService.queryAggregationRecords.mockResolvedValue(mockAggregationQueryResults);
        const result = await controller.queryAggregationData(PARAMS, query);

        expect(mockAggregationService.queryAggregationRecords).toHaveBeenCalledWith(
            ORGANISATION,
            BUILDING,
            LEVEL,
            DEVICE_TYPE,
            query
        );

        expect(result).toEqual(mockAggregationQueryResults)

    })

    test('createAggregationData', async () => {


        const CreateMockCreateQueryResult = {
            items: [{
                "device_id": "MTS-99997",
                "event_timestamp": "2026-04-24T12:34:00Z",
                "agg_type": "max",
                "payload": {
                    "illuminance_sensor": 23,
                    "last_week_total_occupancy": 301,
                    "motion_event": 201,
                    "this_week_cumulative_occupancy": 211
                }
            }]
        }


        mockAggregationService.createAggregationDataEvent.mockResolvedValue(CreateMockCreateQueryResult);
        const result = await controller.createAggregationData(PARAMS, CreateMockCreateQueryResult);

        expect(mockAggregationService.createAggregationDataEvent).toHaveBeenCalledWith(
            ORGANISATION,
            BUILDING,
            LEVEL,
            DEVICE_TYPE,
            CreateMockCreateQueryResult);
        expect(result).toEqual(CreateMockCreateQueryResult)

    });





    test('deleteDeviceHistoryDataEvent', async () => {
        const idsToDelete = ['MTS-9999'];
        const result = await controller.deleteAggregationData(PARAMS, idsToDelete);
        expect(mockAggregationService.deleteAggregationDataEvent).toHaveBeenCalledWith(
            ORGANISATION,
            BUILDING,
            LEVEL,
            DEVICE_TYPE,
            idsToDelete
        );
        expect(result).toBeUndefined();

    })


});

