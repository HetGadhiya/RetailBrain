-- Run once as database owner in pgAdmin
BEGIN;

-- Verify correct database
DO $$
BEGIN
    IF current_database() <> 'retailbrain_kirana' THEN
        RAISE EXCEPTION 'Select retailbrain_kirana first';
    END IF;
END $$;

-- 1. Authentication Sessions Table
CREATE TABLE public.auth_sessions (

    session_id UUID PRIMARY KEY,

    user_id TEXT NOT NULL
        REFERENCES public.app_users(user_id)
        ON DELETE CASCADE,

    expires_at TIMESTAMPTZ NOT NULL,

    revoked_at TIMESTAMPTZ

);

-- Index for faster user session lookup
CREATE INDEX auth_sessions_user
ON public.auth_sessions(user_id);


-- 2. Refresh Tokens Table
CREATE TABLE public.auth_refresh_tokens (

    token_hash TEXT PRIMARY KEY,

    session_id UUID NOT NULL
        REFERENCES public.auth_sessions(session_id)
        ON DELETE CASCADE,

    used_at TIMESTAMPTZ

);

-- Allow only one unused refresh token per session
CREATE UNIQUE INDEX one_current_refresh
ON public.auth_refresh_tokens(session_id)
WHERE used_at IS NULL;


-- Grant permissions to the Spring Boot database user
GRANT SELECT, INSERT, UPDATE
ON public.auth_sessions,
   public.auth_refresh_tokens
TO retailbrain_app;

COMMIT;