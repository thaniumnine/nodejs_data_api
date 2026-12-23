CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TYPE public.desk_booking_status as ENUM (
    'Confirmed',
    'Cancelled'
);


-- an idea for database of desk IDS and rooms, however we decided to store these in firebase

-- CREATE TABLE public.workspace_desks (
--     org_ref_id BIGINT NOT NULL 
--         REFERENCES public.organisations(id),

--     building_ref TEXT NOT NULL,
--     room_ref TEXT NOT NULL,
--     desk_ref TEXT NOT NULL,

--     is_bookable BOOLEAN NOT NULL DEFAULT FALSE,

--     PRIMARY KEY(org_ref_id, building_ref, desk_ref),

--     CHECK (btrim(building_ref) <> ''),
--     CHECK (btrim(room_ref) <> ''),
--     CHECK (btrim(desk_ref) <> '')
-- )


CREATE TABLE public.desk_bookings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    org_ref_id BIGINT NOT NULL
        REFERENCES public.organisations(id),
    building_ref TEXT NOT NULL,
    desk_ref TEXT NOT NULL,
    firebase_user_id TEXT NOT NULL,
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ NOT NULL,
    status public.desk_booking_status
        NOT NULL DEFAULT 'Confirmed',
        
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT desk_bookings_valid_times
        CHECK (end_time > start_time),

    CONSTRAINT desk_bookings_valid_user
        CHECK (btrim(firebase_user_id) <> ''),

    CONSTRAINT desk_bookings_no_overlap
        EXCLUDE USING gist (
                org_ref_id WITH =,
                building_ref WITH =,
                desk_ref WITH =,
                tstzrange(start_time, end_time, '[)') WITH &&
            )
            WHERE (status = 'Confirmed')
);

CREATE INDEX idx_desk_bookings_org_time
ON public.desk_bookings (
    org_ref_id,
    start_time,
    end_time
);

CREATE INDEX idx_desk_bookings_firebase_user
ON public.desk_bookings (firebase_user_id);

    