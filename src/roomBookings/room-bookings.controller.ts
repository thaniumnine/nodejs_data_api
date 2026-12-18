import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards, Headers } from '@nestjs/common';
import { z } from 'zod';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { OrganisationAccessGuard } from '../auth/organisation-access.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthenticatedUser } from '../common/types/authenticated-user.type';

import { RoomBookingsService } from './room-bookings.service';

const bookingIdSchema = z.string().uuid();

const referenceSchema = z.string().trim().min(1).max(255);

const timestampSchema = z.string().datetime({
    offset: true,
});

const createRoomBookingSchema = z.object({
    building_ref: referenceSchema,
    room_ref: referenceSchema,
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

const listRoomBookingsSchema = z.object({
    from: timestampSchema,
    to: timestampSchema,
    building_ref: referenceSchema.optional(),
    room_ref: referenceSchema.optional(),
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

type CreateRoomBookingBody =
    z.infer<typeof createRoomBookingSchema>;

type ListRoomBookingsQuery =
    z.infer<typeof listRoomBookingsSchema>;

@UseGuards(JwtAuthGuard, OrganisationAccessGuard)
@Controller('organisations/:organisation/room-bookings')
export class RoomBookingsController {
    constructor(private readonly roomBookingsService: RoomBookingsService,) { }

    @Post()
    createRoomBooking(
        @Param('organisation') organisation: string,
        @Body(new ZodValidationPipe(createRoomBookingSchema))
        body: CreateRoomBookingBody,
        @CurrentUser() user: AuthenticatedUser,
        @Headers('x-firebase-user-id') firebaseUserId: string,
    ) {
        return this.roomBookingsService.createRoomBooking(
            organisation,
            body,
            user,
            firebaseUserId,
        );
    }

    @Get()
    listRoomBookings(
        @Param('organisation') organisation: string,
        @Query(new ZodValidationPipe(listRoomBookingsSchema))
        query: ListRoomBookingsQuery,

        @CurrentUser()
        user: AuthenticatedUser,
        @Headers('x-firebase-user-id') firebaseUserId: string,
    ) {
        return this.roomBookingsService.listRoomBookings(
            organisation,
            query,
            user,
            firebaseUserId,
        );
    }

    @Patch(':id/cancel')
    cancelRoomBooking(
        @Param('organisation') organisation: string,
        @Param('id', new ZodValidationPipe(bookingIdSchema)) bookingId: string,
        @CurrentUser() user: AuthenticatedUser,
        @Headers('x-firebase-user-id') firebaseUserId: string,
    ) {
        return this.roomBookingsService.cancelRoomBooking(
            organisation,
            bookingId,
            user,
            firebaseUserId
        );
    }

}