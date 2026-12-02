begin;
select
    plan (5);
-- Wall clock and per-question timers agree within 25% -> wall clock.
select
    is (public.effective_attempt_seconds ('2026-01-01T00:00:00Z', '2026-01-01T00:01:40Z', 110, 5400),
        100,
        'agreement uses wall clock');
-- Huge gap -> per-question timers (capped at the window).
select
    is (public.effective_attempt_seconds ('2026-12-02T03:33:12Z', '2026-12-02T03:35:00Z', 5083, 5400),
        5083,
        'large discrepancy falls back to timer sum');
select
    is (public.effective_attempt_seconds ('2026-01-01T00:00:00Z', '2026-01-01T00:01:00Z', 6000, 5400),
        5400,
        'timer sum is capped at the mock window');
select
    is (public.effective_attempt_seconds ('2026-01-01T00:00:00Z', '2026-01-01T00:00:00Z', 50, 5400),
        50,
        'missing wall clock falls back to timers');
select
    is (public.effective_attempt_seconds ('2026-01-01T00:00:00Z', '2026-01-01T00:02:00Z', 0, 5400),
        120,
        'missing timers falls back to wall clock');
end;
