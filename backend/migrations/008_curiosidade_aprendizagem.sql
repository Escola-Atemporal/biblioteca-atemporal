-- Add the thirteenth learning trail to the existing allowed values.

BEGIN;

SET LOCAL lock_timeout = '5s';

ALTER TABLE IF EXISTS public.biblioteca_access_overrides
  DROP CONSTRAINT IF EXISTS biblioteca_access_override_resource,
  ADD CONSTRAINT biblioteca_access_override_resource
  CHECK (resource IN (
    'drafts:read',
    'trail:principios-e-discernimento',
    'trail:emocoes-e-autoconsciencia',
    'trail:autoconhecimento-e-habitos',
    'trail:confianca-e-colaboracao',
    'trail:paradoxos-da-lideranca',
    'trail:resultados-e-legado',
    'trail:letramento-em-ia',
    'trail:ia-automacao-e-dados-aplicados',
    'trail:agilidade-flexibilidade-e-resiliencia',
    'trail:pensamento-analitico-e-sistemico',
    'trail:pensamento-criativo',
    'trail:lideranca-e-influencia-social',
    'trail:curiosidade-e-aprendizagem-continua'
  ));

ALTER TABLE IF EXISTS public.biblioteca_learning_progress
  DROP CONSTRAINT IF EXISTS biblioteca_progress_slug,
  ADD CONSTRAINT biblioteca_progress_slug
  CHECK (trail_slug IN (
    'principios-e-discernimento',
    'emocoes-e-autoconsciencia',
    'autoconhecimento-e-habitos',
    'confianca-e-colaboracao',
    'paradoxos-da-lideranca',
    'resultados-e-legado',
    'letramento-em-ia',
    'ia-automacao-e-dados-aplicados',
    'agilidade-flexibilidade-e-resiliencia',
    'pensamento-analitico-e-sistemico',
    'pensamento-criativo',
    'lideranca-e-influencia-social',
    'curiosidade-e-aprendizagem-continua'
  ));

ALTER TABLE IF EXISTS public.biblioteca_reflection_notes
  DROP CONSTRAINT IF EXISTS biblioteca_reflection_notes_trail_slug_check,
  ADD CONSTRAINT biblioteca_reflection_notes_trail_slug_check
  CHECK (trail_slug IN (
    'principios-e-discernimento',
    'emocoes-e-autoconsciencia',
    'autoconhecimento-e-habitos',
    'confianca-e-colaboracao',
    'paradoxos-da-lideranca',
    'resultados-e-legado',
    'letramento-em-ia',
    'ia-automacao-e-dados-aplicados',
    'agilidade-flexibilidade-e-resiliencia',
    'pensamento-analitico-e-sistemico',
    'pensamento-criativo',
    'lideranca-e-influencia-social',
    'curiosidade-e-aprendizagem-continua'
  ));

ALTER TABLE IF EXISTS public.content_records
  DROP CONSTRAINT IF EXISTS content_records_track_code_check,
  ADD CONSTRAINT content_records_track_code_check
  CHECK (track_code IN (
    '01',
    '02',
    '03',
    '04',
    '05',
    '06',
    '07',
    '08',
    '09',
    '10',
    '11',
    '12',
    '13'
  ));

COMMIT;
