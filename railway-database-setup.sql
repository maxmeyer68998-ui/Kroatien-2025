-- VacationSync Database Setup für Railway PostgreSQL
-- Führen Sie das in der Railway PostgreSQL Console aus

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create enums
DO $$ BEGIN
    CREATE TYPE user_type AS ENUM ('admin', 'regular');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE category_type AS ENUM ('food', 'activities', 'finances', 'general');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Users table
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR UNIQUE,
    first_name VARCHAR,
    last_name VARCHAR,
    profile_image_url VARCHAR,
    phone VARCHAR UNIQUE,
    user_type user_type NOT NULL DEFAULT 'regular',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Trips table
CREATE TABLE IF NOT EXISTS trips (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR NOT NULL,
    description TEXT,
    start_date TIMESTAMP,
    end_date TIMESTAMP,
    created_by UUID NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Shopping items
CREATE TABLE IF NOT EXISTS shopping_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    trip_id UUID NOT NULL,
    category category_type NOT NULL,
    name VARCHAR NOT NULL,
    quantity VARCHAR,
    unit VARCHAR,
    completed BOOLEAN DEFAULT false,
    added_by UUID NOT NULL,
    added_by_name VARCHAR,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Activities
CREATE TABLE IF NOT EXISTS activities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    trip_id UUID NOT NULL,
    category category_type NOT NULL,
    name VARCHAR NOT NULL,
    description TEXT,
    date VARCHAR,
    start_time VARCHAR,
    duration VARCHAR,
    location VARCHAR,
    price VARCHAR,
    completed BOOLEAN DEFAULT false,
    added_by UUID NOT NULL,
    added_by_name VARCHAR,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Polls
CREATE TABLE IF NOT EXISTS polls (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    trip_id UUID NOT NULL,
    category category_type NOT NULL,
    question TEXT NOT NULL,
    created_by UUID NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Poll options
CREATE TABLE IF NOT EXISTS poll_options (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    poll_id UUID NOT NULL,
    option VARCHAR NOT NULL,
    votes VARCHAR DEFAULT '0'
);

-- Poll votes with notes
CREATE TABLE IF NOT EXISTS poll_votes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    poll_id UUID NOT NULL,
    user_id UUID NOT NULL,
    user_name VARCHAR NOT NULL,
    vote VARCHAR NOT NULL,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Expenses
CREATE TABLE IF NOT EXISTS expenses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    trip_id UUID NOT NULL,
    description VARCHAR NOT NULL,
    amount VARCHAR NOT NULL,
    paid_by UUID NOT NULL,
    category category_type NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Chat messages
CREATE TABLE IF NOT EXISTS chat_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    trip_id UUID NOT NULL,
    category category_type NOT NULL,
    message TEXT NOT NULL,
    user_id UUID NOT NULL,
    user_name VARCHAR,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Activity feed
CREATE TABLE IF NOT EXISTS activity_feed (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    trip_id UUID NOT NULL,
    activity_type VARCHAR NOT NULL,
    description TEXT NOT NULL,
    user_id UUID NOT NULL,
    user_name VARCHAR NOT NULL,
    category VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Music requests (additional feature)
CREATE TABLE IF NOT EXISTS music_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    trip_id UUID NOT NULL,
    song_title VARCHAR NOT NULL,
    artist VARCHAR,
    requested_by UUID NOT NULL,
    requested_by_name VARCHAR,
    spotify_url TEXT,
    youtube_url TEXT,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Packlist items (additional feature)
CREATE TABLE IF NOT EXISTS packlist_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    trip_id UUID NOT NULL,
    item_name VARCHAR NOT NULL,
    category VARCHAR,
    added_by UUID NOT NULL,
    added_by_name VARCHAR,
    packed BOOLEAN DEFAULT false,
    packed_by UUID,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Session table for authentication
CREATE TABLE IF NOT EXISTS session (
    sid VARCHAR NOT NULL PRIMARY KEY,
    sess JSON NOT NULL,
    expire TIMESTAMP(6) NOT NULL
);

CREATE INDEX IF NOT EXISTS IDX_session_expire ON session (expire);

-- Insert default admin user
INSERT INTO users (id, email, first_name, last_name, user_type)
VALUES ('84281a9e-2b0f-4a83-a45f-0c1674bfa5af', 'system@vacationsync.local', 'System', 'Admin', 'admin')
ON CONFLICT (id) DO NOTHING;

-- Insert default trip "Kroatien 2025"
INSERT INTO trips (id, name, description, start_date, end_date, created_by)
VALUES (
    'ab71c050-008c-43e6-9f62-97105da236a8',
    'Kroatien 2025',
    'Gemeinsame Kroatien-Reise',
    '2025-09-01 18:00:00',
    '2025-09-09 18:00:00',
    '84281a9e-2b0f-4a83-a45f-0c1674bfa5af'
)
ON CONFLICT (id) DO NOTHING;

SELECT 'VacationSync Database Setup für Railway Complete!' as result;