DROP POLICY "Participants append valid quiz events" ON public.quiz_events;

CREATE POLICY "Participants append valid quiz events"
ON public.quiz_events
FOR INSERT
TO anon, authenticated
WITH CHECK (
  category IN ('sweet','sour','bitter','salty','rich','spicy','umami')
  AND event_type IN ('started','answer','undo','restarted','completed','left')
  AND sequence BETWEEN 1 AND 10000
  AND question_index BETWEEN 1 AND 8
  AND language IN ('en','ko')
  AND length(dataset_version) BETWEEN 1 AND 40
  AND (comparison_id IS NULL OR length(comparison_id) BETWEEN 1 AND 80)
  AND (option_a IS NULL OR length(option_a) BETWEEN 1 AND 160)
  AND (option_b IS NULL OR length(option_b) BETWEEN 1 AND 160)
  AND (selected_option IS NULL OR selected_option IN ('A','B'))
  AND (response_time_ms IS NULL OR response_time_ms BETWEEN 0 AND 86400000)
  AND (score IS NULL OR score BETWEEN 0 AND 10)
  AND (
    event_type <> 'answer'
    OR (
      comparison_id IS NOT NULL
      AND option_a IS NOT NULL
      AND option_b IS NOT NULL
      AND selected_option IS NOT NULL
      AND response_time_ms IS NOT NULL
    )
  )
  AND (event_type <> 'completed' OR score IS NOT NULL)
);