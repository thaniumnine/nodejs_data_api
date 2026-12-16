import {
    Injectable,
    ConflictException,
    NotFoundException,
} from '@nestjs/common';

import { DatabaseService } from '../database/database.service';
import { AuthService } from '../auth/auth.service';
import { AuditLogService } from '../auditLogs/audit-log.service';
import type { AuthenticatedUser } from '../common/types/authenticated-user.type';
import { OrganisationService } from 'src/organisations/organisations.service';

export type CreateRoomBookingInput = {
    building_ref: string;
    room_ref: string;
    start_time: string;
    end_time: string;
};

export type ListRoomBookingsInput = {
    from: string;
    to: string;
    building_ref?: string;
    room_ref?: string;
};

@Injectable()
export class RoomBookingsService {
    constructor(
        private readonly database: DatabaseService,
        private readonly authService: AuthService,
        private readonly auditLogService: AuditLogService,
    ) { }

    // POST: book a room
    async createRoomBooking(
        organisation: string,
        input: CreateRoomBookingInput,
        user: AuthenticatedUser,
    ) {
        const orgRefId =
            await this.authService.requireOrganisationAccess(
                user,
                organisation,
            );

        try {
            return await this.database.db.transaction().execute(async trx => {

                const booking = await trx.insertInto('room_bookings')
                    .values({
                        org_ref_id: orgRefId,
                        building_ref: input.building_ref,
                        room_ref: input.room_ref,
                        user_id: user.id,
                        start_time: input.start_time,
                        end_time: input.end_time,
                        status: 'Confirmed',
                    })
                    .returningAll()
                    .executeTakeFirstOrThrow();

                await this.auditLogService.record(trx, {
                    userId: user.id,
                    orgRefId,
                    action: 'CREATE_ROOM_BOOKING',
                    actionInfo: {
                        http_method: 'POST',
                        booking_id: booking.id,
                        building_ref: input.building_ref,
                        room_ref: input.room_ref,
                        start_time: input.start_time,
                        end_time: input.end_time,
                    },
                });

                return booking;
            });
        } catch (error) {
            // PostgreSQL exclusion constraint violation.
            if (
                typeof error === 'object' &&
                error !== null &&
                'code' in error &&
                error.code === '23P01'
            ) {
                throw new ConflictException(
                    'This room is already booked during the selected time.',
                );
            }

            throw error;
        }
    }





}