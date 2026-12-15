-- A separate, private review collection. The content is loaded outside of Git.
-- Existing access, progress, notebook and editorial records are left untouched.
CREATE TABLE IF NOT EXISTS biblioteca_thematic_collections (
  code text PRIMARY KEY,
  document jsonb NOT NULL CHECK (
    jsonb_typeof(document) = 'object'
    AND document ? 'items' AND jsonb_typeof(document->'items') = 'array'
    AND jsonb_array_length(document->'items') = 19
  ),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS biblioteca_thematic_progress (
  collection text NOT NULL REFERENCES biblioteca_thematic_collections(code),
  email text NOT NULL CHECK (email = lower(btrim(email)) AND email <> ''),
  theme text NOT NULL CHECK (theme ~ '^(0[1-9]|1[0-9])$'),
  phase text NOT NULL CHECK (phase IN ('presenca','clareira','espectro','campo','ciclo','horizonte')),
  note text NOT NULL DEFAULT '' CHECK (length(note) <= 4000),
  completed boolean NOT NULL DEFAULT false,
  revision integer NOT NULL DEFAULT 1 CHECK (revision >= 1),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (collection, email, theme, phase)
);
