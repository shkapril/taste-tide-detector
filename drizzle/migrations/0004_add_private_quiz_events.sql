CREATE TABLE public.quiz_events (
 id uuid PRIMARY KEY,
 session_id uuid NOT NULL,
 attempt_id uuid NOT NULL,
 sequence integer NOT NULL CHECK (sequence BETWEEN 1 AND 10000),
 category text NOT NULL CHECK (category IN ('sweet','sour','bitter','salty','rich','spicy','umami')),
 event_type text NOT NULL CHECK (event_type IN ('started','answer','undo','restarted','completed','left')),
 question_index integer NOT NULL CHECK (question_index BETWEEN 1 AND 8),
 comparison_id text CHECK (length(comparison_id) BETWEEN 1 AND 80),
 option_a text CHECK (length(option_a) BETWEEN 1 AND 160),
 option_b text CHECK (length(option_b) BETWEEN 1 AND 160),
 selected_option text CHECK (selected_option IN ('A','B')),
 response_time_ms integer CHECK (response_time_ms BETWEEN 0 AND 86400000),
 score double precision CHECK (score BETWEEN 0 AND 10),
 language text NOT NULL CHECK (language IN ('en','ko')),
 dataset_version text NOT NULL CHECK (length(dataset_version) BETWEEN 1 AND 40),
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE (attempt_id, sequence),
 CHECK (event_type <> 'answer' OR (comparison_id IS NOT NULL AND option_a IS NOT NULL AND option_b IS NOT NULL AND selected_option IS NOT NULL AND response_time_ms IS NOT NULL)),
 CHECK (event_type <> 'completed' OR score IS NOT NULL)
);
GRANT INSERT ON public.quiz_events TO anon, authenticated;
GRANT ALL ON public.quiz_events TO service_role;
ALTER TABLE public.quiz_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Participants append valid quiz events" ON public.quiz_events FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE INDEX quiz_events_category_created_idx ON public.quiz_events (category, created_at);
CREATE INDEX quiz_events_session_idx ON public.quiz_events (session_id);
COMMENT ON TABLE public.quiz_events IS 'Private anonymous append-only quiz events. No client reads. Undo and restart events must be considered when analysing answers; absence of completion is not proof of closing the browser.';