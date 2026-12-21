import {
    Injectable,
    NotFoundException,
    BadRequestException,
    UnauthorizedException,
} from '@nestjs/common';

import { DatabaseService } from '../database/database.service';
import { AuthService } from '../auth/auth.service';
import { AuditLogService } from '../auditLogs/audit-log.service';

import type { AuthenticatedUser } from '../common/types/authenticated-user.type';

import {
    encryptGuestValue,
    decryptGuestValue,
} from './guest-encryption.utils';

export type CreateGuestBookingInput = {
    room_booking_id: string;
    guest_name: string;
    guest_email: string;
}

export type ListGuestBookingInput = {
    from: string;
    to: string;
    room_booking_id?: string;
}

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
}