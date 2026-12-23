import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards, Headers } from '@nestjs/common';
import { z } from 'zod';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { OrganisationAccessGuard } from '../auth/organisation-access.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthenticatedUser } from '../common/types/authenticated-user.type';

import { DeskBookingsService } from './desk-bookings.service';

const bookingIdSchema = z.string().uuid();

const referenceSchema = z.string().trim().min(1).max(255);

const timestampSchema = z.string().datetime({
    offset: true,
});

const createDeskBookingSchema = z.object({
    building_ref: referenceSchema,
    desk_ref: referenceSchema,
    start_time: timestampSchema,
    end_time: timestampSchema,
}).strict().refine(
    body =>
        Date.parse(body.end_time) >
        Date.parse(body.start_time),
    {
        message: 'End time must be after start time.',
        path: ['end_time'],
    },
);

const listDeskBookingsSchema = z.object({
    from: timestampSchema,
    to: timestampSchema,
    building_ref: referenceSchema.optional(),
    desk_ref: referenceSchema.optional(),
    mine_only: z.enum(['true', 'false']).optional(),
}).strict().refine(
    query =>
        Date.parse(query.to) >
        Date.parse(query.from),
    {
        message: 'End of range must be after start of range.',
        path: ['to'],
    },
);

type CreateDeskBookingBody =
    z.infer<typeof createDeskBookingSchema>;

type ListDeskBookingsQuery =
    z.infer<typeof listDeskBookingsSchema>;

@UseGuards(JwtAuthGuard, OrganisationAccessGuard)
@Controller('organisations/:organisation/desk-bookings')
export class DeskBookingsController {
    constructor(private readonly deskBookingsService: DeskBookingsService,) { }

    @Post()
    createDeskBooking(
        @Param('organisation') organisation: string,
        @Body(new ZodValidationPipe(createDeskBookingSchema))
        body: CreateDeskBookingBody,
        @CurrentUser() user: AuthenticatedUser,
        @Headers('x-firebase-user-id') firebaseUserId: string,
    ) {
        return this.deskBookingsService.createDeskBooking(
            organisation,
            body,
            user,
            firebaseUserId,
        );
    }

    @Get()
    listDeskBookings(
        @Param('organisation') organisation: string,
        @Query(new ZodValidationPipe(listDeskBookingsSchema))
        query: ListDeskBookingsQuery,
        @CurrentUser()
        user: AuthenticatedUser,
        @Headers('x-firebase-user-id') firebaseUserId: string,
    ) {
        return this.deskBookingsService.listDeskBookings(
            organisation,
            query,
            user,
            firebaseUserId,
        );
    }

    @Patch(':id/cancel')
    cancelDeskBooking(
        @Param('organisation') organisation: string,
        @Param('id', new ZodValidationPipe(bookingIdSchema)) bookingId: string,
        @CurrentUser() user: AuthenticatedUser,
        @Headers('x-firebase-user-id') firebaseUserId: string,
    ) {
        return this.deskBookingsService.cancelDeskBooking(
            organisation,
            bookingId,
            user,
            firebaseUserId
        );
    }

}