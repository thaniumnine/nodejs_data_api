CREATE TYPE public.guest_booking_status AS ENUM (
    'Registered',
    'Arrived',
    'Completed',
    'Cancelled'
);

CREATE TABLE public.guest_bookings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    room_booking_id UUID NOT NULL
        REFERENCES public.room_bookings(id),

    guest_name_encrypted TEXT NOT NULL,
    guest_email_encrypted TEXT NOT NULL,

    status public.guest_booking_status
        NOT NULL DEFAULT 'Registered',

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_guest_bookings_room_booking
ON public.guest_bookings (room_booking_id);