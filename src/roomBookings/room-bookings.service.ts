import {
    Injectable,
    ConflictException,
    NotFoundException,
    BadGatewayException,
    BadRequestException,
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
    mine_only?: 'true' | 'false';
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
        firebaseUserId: string,
    ) {
        const orgRefId =
            await this.authService.requireOrganisationAccess(
                user,
                organisation,
            );

        if (Date.parse(input.start_time) < Date.now()) {
            throw new BadRequestException('Cannot create a reservation in the past.',);
        }

        try {
            return await this.database.db.transaction().execute(async trx => {

                const booking = await trx.insertInto('room_bookings')
                    .values({
                        org_ref_id: orgRefId,
                        building_ref: input.building_ref,
                        room_ref: input.room_ref,
                        firebase_user_id: firebaseUserId,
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

    //GET: retrieve list of room bookings within a date range
    async listRoomBookings(
        organisation: string,
        input: ListRoomBookingsInput,
        user: AuthenticatedUser,
        firebaseUserId: string,
    ) {
        const orgRefId =
            await this.authService.requireOrganisationAccess(
                user,
                organisation,
            );

        let query = this.database.db
            .selectFrom('room_bookings')
            .selectAll()
            .where('org_ref_id', '=', orgRefId)
            .where('status', '=', 'Confirmed')
            .where('start_time', '<', new Date(input.to))
            .where('end_time', '>', new Date(input.from));

        //optionally retrieve only current user's bookings
        if (input.mine_only === 'true') {
            query = query.where(
                'firebase_user_id', '=', firebaseUserId,
            );
        }

        if (input.building_ref !== undefined) {
            query = query.where(
                'building_ref',
                '=',
                input.building_ref,
            );
        }

        if (input.room_ref !== undefined) {
            query = query.where(
                'room_ref',
                '=',
                input.room_ref,
            );
        }

        const bookings = await query.orderBy('start_time', 'asc').execute();

        //other occupants only need to know whether a room is booked, not the identity of the booking owner
        const records = bookings.map(
            ({ firebase_user_id, ...booking }) => ({
                ...booking,
                is_mine: firebase_user_id === firebaseUserId,
            }),
        );

        return {
            records,
            count: records.length,
        };
    }

    // PATCH: cancel an existing room booking
    async cancelRoomBooking(
        organisation: string,
        bookingId: string,
        user: AuthenticatedUser,
        firebaseUserId: string,
    ) {
        const orgRefId =
            await this.authService.requireOrganisationAccess(
                user,
                organisation,
            );

        return this.database.db
            .transaction()
            .execute(async trx => {

                const booking = await trx.updateTable('room_bookings')
                    .set({ status: 'Cancelled', })
                    .where('id', '=', bookingId)
                    .where('org_ref_id', '=', orgRefId)
                    .where('firebase_user_id', '=', firebaseUserId)
                    .where('status', '=', 'Confirmed')
                    .returningAll()
                    .executeTakeFirst();

                if (!booking) {
                    throw new NotFoundException(
                        'No active room booking found.'
                    );
                }

                // Cancel any pending guest registrations for this room.
                const cancelledGuests = await trx
                    .updateTable('guest_bookings')
                    .set({
                        status: 'Cancelled',
                    })
                    .where('room_booking_id', '=', bookingId)
                    .where('status', '=', 'Registered')
                    .returning('id')
                    .execute();

                await this.auditLogService.record(trx, {
                    userId: user.id,
                    orgRefId,
                    action: 'CANCEL_ROOM_BOOKING',
                    actionInfo: {
                        http_method: 'PATCH',
                        booking_id: bookingId,
                        cancelled_guest_count: cancelledGuests.length,
                        cancelled_guest_ids: cancelledGuests.map(guest => guest.id),
                    }
                });

                return booking;
            });
    }
}