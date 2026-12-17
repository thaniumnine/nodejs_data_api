CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TYPE public.room_booking_status AS ENUM (
    'Confirmed',
    'Cancelled'
);

CREATE TABLE public.room_bookings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    org_ref_id BIGINT NOT NULL
        REFERENCES public.organisations(id),

    building_ref TEXT NOT NULL,
    room_ref TEXT NOT NULL,

    -- Firebase identity of the occupant who owns the booking.
    firebase_user_id TEXT NOT NULL,

    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ NOT NULL,

    status public.room_booking_status
        NOT NULL DEFAULT 'Confirmed',

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT room_bookings_valid_times
        CHECK (end_time > start_time),

    CONSTRAINT room_bookings_valid_building
        CHECK (btrim(building_ref) <> ''),

    CONSTRAINT room_bookings_valid_room
        CHECK (btrim(room_ref) <> ''),

    CONSTRAINT room_bookings_valid_user
        CHECK (btrim(firebase_user_id) <> ''),

    CONSTRAINT room_bookings_no_overlap
        EXCLUDE USING gist (
            org_ref_id WITH =,
            building_ref WITH =,
            room_ref WITH =,
            tstzrange(start_time, end_time, '[)') WITH &&
        )
        WHERE (status = 'Confirmed')
);

CREATE INDEX idx_room_bookings_org_time
ON public.room_bookings (
    org_ref_id,
    start_time,
    end_time
);

-- Improve retrieval of an occupant's personal bookings.
CREATE INDEX idx_room_bookings_firebase_user
ON public.room_bookings (firebase_user_id);