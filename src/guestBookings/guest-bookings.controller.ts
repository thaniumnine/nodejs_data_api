import {
    Body,
    Controller,
    Get,
    Param,
    Patch,
    Post,
    Query,
    UseGuards,
    Headers,
} from '@nestjs/common';

import { z } from 'zod';

import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { OrganisationAccessGuard } from '../auth/organisation-access.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthenticatedUser } from '../common/types/authenticated-user.type';

import { GuestBookingService } from './guest-bookings.service';

const bookingIdSchema = z.string().uuid();

const timestampSchema = z.string().datetime({
    offset: true,
});

// Validate guest registration details.
const createGuestBookingSchema = z.object({
    room_booking_id: bookingIdSchema,
    guest_name: z.string().trim().min(1).max(150),
    guest_email: z.string().trim().email().max(254),
}).strict();

// Validate the requested date range.
const listGuestBookingsSchema = z.object({
    from: timestampSchema,
    to: timestampSchema,
    room_booking_id: bookingIdSchema.optional(),
}).strict().refine(
    query => Date.parse(query.to) > Date.parse(query.from),
    {
        message: 'End of range must be after start of range.',
        path: ['to'],
    },
);

// Validate the requested guest status.
const updateGuestStatusSchema = z.object({
    status: z.enum([
        'Arrived',
        'Completed',
        'Cancelled',
    ]),
}).strict();

type CreateGuestBookingBody =
    z.infer<typeof createGuestBookingSchema>;

type ListGuestBookingsQuery =
    z.infer<typeof listGuestBookingsSchema>;

type UpdateGuestStatusBody =
    z.infer<typeof updateGuestStatusSchema>;

@UseGuards(
    JwtAuthGuard,
    OrganisationAccessGuard,
)
@Controller('organisations/:organisation/guest-bookings')
export class GuestBookingsController {
    constructor(
        private readonly guestBookingsService: GuestBookingService,
    ) {}

    @Post()
    createGuestBooking(
        @Param('organisation') organisation: string,
        @Body(new ZodValidationPipe(createGuestBookingSchema))
        body: CreateGuestBookingBody,
        @CurrentUser() user: AuthenticatedUser,
        @Headers('x-firebase-user-id') firebaseUserId: string,
    ) {
        return this.guestBookingsService.createGuestBooking(
            organisation,
            body,
            user,
            firebaseUserId,
        );
    }

    @Get()
    listGuestBookings(
        @Param('organisation') organisation: string,
        @Query(new ZodValidationPipe(listGuestBookingsSchema))
        query: ListGuestBookingsQuery,
        @CurrentUser() user: AuthenticatedUser,
        @Headers('x-firebase-user-id') firebaseUserId: string,
    ) {
        return this.guestBookingsService.listGuestBookings(
            organisation,
            query,
            user,
            firebaseUserId,
        );
    }

    @Patch(':id/status')
    updateGuestStatus(
        @Param('organisation') organisation: string,
        @Param('id', new ZodValidationPipe(bookingIdSchema))
        guestBookingId: string,
        @Body(new ZodValidationPipe(updateGuestStatusSchema))
        body: UpdateGuestStatusBody,
        @CurrentUser() user: AuthenticatedUser,
        @Headers('x-firebase-user-id') firebaseUserId: string,
    ) {
        return this.guestBookingsService.updateGuestStatus(
            organisation,
            guestBookingId,
            body,
            user,
            firebaseUserId,
        );
    }
}