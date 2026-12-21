import {
    Injectable,
    NotFoundException,
    BadRequestException,
    UnauthorizedException,
    ConflictException,
} from '@nestjs/common';

import { DatabaseService } from '../database/database.service';
import { AuthService } from '../auth/auth.service';
import { AuditLogService } from '../auditLogs/audit-log.service';
import type { AuthenticatedUser } from '../common/types/authenticated-user.type';
import { encryptGuestValue, decryptGuestValue, } from './guest-encryption.utils';
import type { GuestBookingStatus } from '../database/db.types';

export type CreateGuestBookingInput = {
    room_booking_id: string;
    guest_name: string;
    guest_email: string;
}

export type ListGuestBookingsInput = {
    from: string;
    to: string;
    room_booking_id?: string;
}

export type UpdateGuestStatusInput = {
    status: Exclude<GuestBookingStatus, 'Registered'>;
};

// we dont want users accidentally changing a completed visit back to Registered
const allowedStatusTransitions: Record<
    GuestBookingStatus,
    GuestBookingStatus[]
> = {
    Registered: ['Arrived', 'Cancelled'],
    Arrived: ['Completed'],
    Completed: [],
    Cancelled: [],
};

@Injectable()
export class GuestBookingService {
    constructor(
        private readonly database: DatabaseService,
        private readonly authService: AuthService,
        private readonly auditLogService: AuditLogService,
    ) { }

    // POST : register a guest against an existing room booking
    async createGuestBooking(
        organisation: string,
        input: CreateGuestBookingInput,
        user: AuthenticatedUser,
        firebaseUserId: string,
    ) {
        if (!firebaseUserId) {
            throw new UnauthorizedException();
        }

        const orgRefId =
            await this.authService.requireOrganisationAccess(
                user,
                organisation,
            );

        return this.database.db.transaction().execute(async trx => {

            //verify that the room booking belongs to the host
            const roomBooking = await trx
                .selectFrom('room_bookings')
                .selectAll()
                .where('id', '=', input.room_booking_id)
                .where('org_ref_id', '=', orgRefId)
                .where('firebase_user_id', '=', firebaseUserId)
                .where('status', '=', 'Confirmed')
                .forUpdate()
                .executeTakeFirst();

            if (!roomBooking) {
                throw new NotFoundException('No active room booking found');
            }

            // Only allow guests to be added to upcoming reservations.
            if (roomBooking.start_time.getTime() <= Date.now()) {
                throw new BadRequestException(
                    'Guests can only be added to upcoming reservations.',
                );
            }

            // Encrypt personal information before storing it.
            const guest = await trx
                .insertInto('guest_bookings')
                .values({
                    room_booking_id: input.room_booking_id,
                    guest_name_encrypted:
                        encryptGuestValue(input.guest_name),
                    guest_email_encrypted:
                        encryptGuestValue(input.guest_email),
                    status: 'Registered',
                })
                .returningAll()
                .executeTakeFirstOrThrow();

            // Record the action without logging names or emails.
            await this.auditLogService.record(trx, {
                userId: user.id,
                orgRefId,
                action: 'CREATE_GUEST_BOOKING',
                actionInfo: {
                    http_method: 'POST',
                    guest_booking_id: guest.id,
                    room_booking_id: input.room_booking_id,
                    actor_firebase_user_id: firebaseUserId,
                },
            });

            return {
                id: guest.id,
                room_booking_id: guest.room_booking_id,
                guest_name: input.guest_name,
                guest_email: input.guest_email,
                status: guest.status,
                created_at: guest.created_at,
            };
        })
    }

    // GET: retrieve the host's guest bookings within a date range
    async listGuestBookings(
        organisation: string,
        input: ListGuestBookingsInput,
        user: AuthenticatedUser,
        firebaseUserId: string,
    ) {
        if (!firebaseUserId) {
            throw new UnauthorizedException();
        }

        const orgRefId =
            await this.authService.requireOrganisationAccess(
                user,
                organisation,
            );

        let query = this.database.db
            .selectFrom('guest_bookings as g')
            .innerJoin(
                'room_bookings as r',
                'r.id',
                'g.room_booking_id',
            )
            .select([
                'g.id',
                'g.room_booking_id',
                'g.guest_name_encrypted',
                'g.guest_email_encrypted',
                'g.status',
                'g.created_at',
                'r.building_ref',
                'r.room_ref',
                'r.start_time',
                'r.end_time',
                'r.status as room_booking_status',
            ])
            .where('r.org_ref_id', '=', orgRefId)
            .where('r.firebase_user_id', '=', firebaseUserId)
            .where('r.start_time', '<', new Date(input.to))
            .where('r.end_time', '>', new Date(input.from));

        // Optionally retrieve guests for a specific reservation.
        if (input.room_booking_id !== undefined) {
            query = query.where(
                'g.room_booking_id',
                '=',
                input.room_booking_id,
            );
        }

        const guests = await query
            .orderBy('r.start_time', 'asc')
            .execute();

        // Only decrypt records belonging to the authorised host.
        const records = guests.map(
            ({
                guest_name_encrypted,
                guest_email_encrypted,
                ...guest
            }) => ({
                ...guest,
                guest_name:
                    decryptGuestValue(guest_name_encrypted),
                guest_email:
                    decryptGuestValue(guest_email_encrypted),
            }),
        );

        return {
            records,
            count: records.length,
        };

    }

    // PATCH: update the status of a guest registration.
    async updateGuestStatus(
        organisation: string,
        guestBookingId: string,
        input: UpdateGuestStatusInput,
        user: AuthenticatedUser,
        firebaseUserId: string,
    ) {
        if (!firebaseUserId) {
            throw new UnauthorizedException();
        }

        const orgRefId =
            await this.authService.requireOrganisationAccess(
                user,
                organisation,
            );

        return this.database.db.transaction().execute(async trx => {

            // Verify ownership and lock the associated room booking.
            const roomBooking = await trx
                .selectFrom('room_bookings')
                .select(['id', 'status'])
                .where('org_ref_id', '=', orgRefId)
                .where('firebase_user_id', '=', firebaseUserId)
                .where('id', '=', eb =>
                    eb.selectFrom('guest_bookings')
                        .select('room_booking_id')
                        .where('id', '=', guestBookingId)
                )
                .forUpdate()
                .executeTakeFirst();

            if (!roomBooking) {
                throw new NotFoundException(
                    'Guest booking not found.',
                );
            }

            const guest = await trx
                .selectFrom('guest_bookings')
                .select(['id', 'status'])
                .where('id', '=', guestBookingId)
                .where('room_booking_id', '=', roomBooking.id)
                .executeTakeFirst();

            if (!guest) {
                throw new NotFoundException(
                    'Guest booking not found.',
                );
            }

            // Validate the requested status change.
            if (
                !allowedStatusTransitions[guest.status]
                    .includes(input.status)
            ) {
                throw new ConflictException(
                    `Cannot change guest status from ${guest.status
                    } to ${input.status}.`,
                );
            }

            // Prevent arrival against a cancelled reservation.
            if (
                input.status === 'Arrived' &&
                roomBooking.status !== 'Confirmed'
            ) {
                throw new ConflictException(
                    'The associated room reservation is cancelled.',
                );
            }

            const updatedGuest = await trx
                .updateTable('guest_bookings')
                .set({
                    status: input.status,
                })
                .where('id', '=', guestBookingId)
                .where('status', '=', guest.status)
                .returning([
                    'id',
                    'room_booking_id',
                    'status',
                    'created_at',
                ])
                .executeTakeFirst();

            if (!updatedGuest) {
                throw new ConflictException(
                    'Guest status has already changed.',
                );
            }

            await this.auditLogService.record(trx, {
                userId: user.id,
                orgRefId,
                action: 'UPDATE_GUEST_BOOKING_STATUS',
                actionInfo: {
                    http_method: 'PATCH',
                    guest_booking_id: guestBookingId,
                    room_booking_id: roomBooking.id,
                    previous_status: guest.status,
                    new_status: input.status,
                    actor_firebase_user_id: firebaseUserId,
                },
            });

            return updatedGuest;
        });
    }
}