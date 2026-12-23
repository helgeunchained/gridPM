CREATE TABLE IF NOT EXISTS demo_workspace (
  id text PRIMARY KEY,
  revision integer NOT NULL DEFAULT 0,
  data jsonb NOT NULL
);

CREATE TABLE IF NOT EXISTS projects (
  workspace_id text NOT NULL REFERENCES demo_workspace(id),
  id text NOT NULL,
  ordinal integer NOT NULL,
  method text NOT NULL CHECK (method IN ('classic', 'agile')),
  deadline date,
  details jsonb NOT NULL,
  PRIMARY KEY (workspace_id, id)
);

-- A draft project can start before its delivery date is known.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_attribute WHERE attrelid='projects'::regclass
             AND attname='deadline' AND attnotnull) THEN
    ALTER TABLE projects ALTER COLUMN deadline DROP NOT NULL;
  END IF;
END $$;

-- Rename the method atomically inside the existing startup transaction.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='projects'::regclass
      AND conname='projects_method_check' AND pg_get_constraintdef(oid) LIKE '%scrum%') THEN
    ALTER TABLE projects DROP CONSTRAINT projects_method_check;
    UPDATE demo_workspace w SET revision=revision+1 WHERE EXISTS
      (SELECT 1 FROM projects p WHERE p.workspace_id=w.id AND p.method='scrum');
    UPDATE projects SET method='agile' WHERE method='scrum';
    ALTER TABLE projects ADD CONSTRAINT projects_method_check CHECK (method IN ('classic','agile'));
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS project_items (
  workspace_id text NOT NULL,
  project_id text NOT NULL,
  id text NOT NULL,
  ordinal integer NOT NULL,
  item_type text NOT NULL,
  title text NOT NULL CHECK (length(title) > 0),
  status text NOT NULL CHECK (status IN ('todo','in_progress','blocked','done','review')),
  details jsonb NOT NULL,
  PRIMARY KEY (workspace_id, project_id, id),
  FOREIGN KEY (workspace_id, project_id) REFERENCES projects(workspace_id, id)
);

CREATE TABLE IF NOT EXISTS item_dependencies (
  workspace_id text NOT NULL,
  project_id text NOT NULL,
  source_id text NOT NULL,
  target_id text NOT NULL,
  relation_type text NOT NULL,
  PRIMARY KEY (workspace_id, project_id, source_id, target_id, relation_type),
  FOREIGN KEY (workspace_id, project_id, source_id) REFERENCES project_items(workspace_id, project_id, id),
  FOREIGN KEY (workspace_id, project_id, target_id) REFERENCES project_items(workspace_id, project_id, id),
  CHECK (source_id <> target_id)
);

CREATE TABLE IF NOT EXISTS item_approvals (
  workspace_id text NOT NULL,
  project_id text NOT NULL,
  item_id text NOT NULL,
  decision text NOT NULL CHECK (decision IN ('pending','changes_requested','approved')),
  file_required boolean NOT NULL,
  asset_id text,
  history jsonb NOT NULL,
  PRIMARY KEY (workspace_id, project_id, item_id),
  FOREIGN KEY (workspace_id, project_id, item_id) REFERENCES project_items(workspace_id, project_id, id)
);

ALTER TABLE item_approvals ADD COLUMN IF NOT EXISTS configuration jsonb NOT NULL DEFAULT '{}'::jsonb;

CREATE TABLE IF NOT EXISTS chat_notifications (
  workspace_id text NOT NULL,
  id text PRIMARY KEY,
  recipient_id text NOT NULL,
  project_id text NOT NULL,
  channel_id text NOT NULL,
  message_id text NOT NULL,
  created_at timestamptz NOT NULL,
  read_at timestamptz,
  UNIQUE (workspace_id, recipient_id, message_id),
  FOREIGN KEY (workspace_id, project_id) REFERENCES projects(workspace_id, id)
);

CREATE INDEX IF NOT EXISTS chat_notifications_inbox
  ON chat_notifications (workspace_id, recipient_id, created_at DESC);

CREATE TABLE IF NOT EXISTS project_file_content (
  workspace_id text NOT NULL,
  project_id text NOT NULL,
  asset_id text NOT NULL,
  content bytea NOT NULL,
  PRIMARY KEY (workspace_id, project_id, asset_id),
  FOREIGN KEY (workspace_id, project_id) REFERENCES projects(workspace_id, id)
);

CREATE TABLE IF NOT EXISTS local_access_grants (
  workspace_id text NOT NULL REFERENCES demo_workspace(id),
  token_hash text NOT NULL,
  person_id text NOT NULL,
  project_id text,
  kind text NOT NULL CHECK (kind IN ('invite','session')),
  expires_at timestamptz NOT NULL,
  PRIMARY KEY (workspace_id, token_hash)
);

-- A root is the workspace + library + optional project. Names never form paths.
CREATE TABLE IF NOT EXISTS asset_folders (
  workspace_id text NOT NULL REFERENCES demo_workspace(id),
  id text NOT NULL,
  library text NOT NULL CHECK (library IN ('project','global','templates')),
  project_id text,
  scope_key text GENERATED ALWAYS AS (library || ':' || coalesce(project_id,'')) STORED,
  parent_id text,
  name text NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 120),
  created_by text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (workspace_id,id),
  UNIQUE (workspace_id,scope_key,id),
  CHECK ((library='project') = (project_id IS NOT NULL)),
  CHECK (parent_id IS DISTINCT FROM id),
  FOREIGN KEY (workspace_id,project_id) REFERENCES projects(workspace_id,id),
  FOREIGN KEY (workspace_id,scope_key,parent_id) REFERENCES asset_folders(workspace_id,scope_key,id)
);
CREATE UNIQUE INDEX IF NOT EXISTS asset_folder_siblings
  ON asset_folders(workspace_id,scope_key,parent_id,lower(name)) NULLS NOT DISTINCT;

CREATE TABLE IF NOT EXISTS asset_files (
  workspace_id text NOT NULL REFERENCES demo_workspace(id),
  id text NOT NULL,
  library text NOT NULL CHECK (library IN ('project','global','templates')),
  project_id text,
  scope_key text GENERATED ALWAYS AS (library || ':' || coalesce(project_id,'')) STORED,
  folder_id text,
  name text NOT NULL CHECK (length(name) BETWEEN 1 AND 200),
  PRIMARY KEY (workspace_id,id),
  CHECK ((library='project') = (project_id IS NOT NULL)),
  FOREIGN KEY (workspace_id,project_id) REFERENCES projects(workspace_id,id),
  FOREIGN KEY (workspace_id,scope_key,folder_id) REFERENCES asset_folders(workspace_id,scope_key,id)
);
CREATE INDEX IF NOT EXISTS asset_files_in_folder ON asset_files(workspace_id,scope_key,folder_id);

CREATE TABLE IF NOT EXISTS asset_versions (
  workspace_id text NOT NULL,
  id text NOT NULL,
  file_id text NOT NULL,
  version integer NOT NULL CHECK (version>0),
  filename text NOT NULL,
  uploaded_by text NOT NULL,
  uploaded_at timestamptz NOT NULL DEFAULT now(),
  content bytea NOT NULL CHECK (octet_length(content) BETWEEN 1 AND 10485760),
  PRIMARY KEY (workspace_id,id),
  UNIQUE (workspace_id,file_id,version),
  FOREIGN KEY (workspace_id,file_id) REFERENCES asset_files(workspace_id,id)
);

-- Personal inbox changes must not invalidate other users' project edits.
CREATE TABLE IF NOT EXISTS recipient_inbox (
  workspace_id text NOT NULL REFERENCES demo_workspace(id),
  recipient_id text NOT NULL,
  revision integer NOT NULL DEFAULT 1,
  state jsonb NOT NULL DEFAULT '{}',
  PRIMARY KEY (workspace_id,recipient_id)
);

CREATE TABLE IF NOT EXISTS direct_messages (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  workspace_id text NOT NULL REFERENCES demo_workspace(id),
  sender text NOT NULL,
  recipient text NOT NULL CHECK (recipient <> sender),
  body text NOT NULL CHECK (length(body) BETWEEN 1 AND 4000),
  sent_at timestamptz NOT NULL DEFAULT now(),
  unread boolean NOT NULL DEFAULT true
);
CREATE INDEX IF NOT EXISTS direct_thread ON direct_messages(workspace_id, sender, recipient, id);
CREATE INDEX IF NOT EXISTS direct_pending ON direct_messages(workspace_id, recipient, sender) WHERE unread;

CREATE TABLE IF NOT EXISTS gridbot_threads (
  workspace_id text REFERENCES demo_workspace(id),
  owner_id text NOT NULL,
  id uuid NOT NULL,
  thread jsonb NOT NULL,
  PRIMARY KEY(workspace_id,owner_id,id)
);
CREATE TABLE IF NOT EXISTS gridbot_settings (
  workspace_id text REFERENCES demo_workspace(id),
  owner_id text NOT NULL,
  model text NOT NULL,
  PRIMARY KEY(workspace_id,owner_id)
);

CREATE UNIQUE INDEX IF NOT EXISTS projects_business_number
  ON projects(workspace_id,(details->>'projectNumber'));

CREATE TABLE IF NOT EXISTS project_bookings (
  workspace_id text NOT NULL,
  project_id text NOT NULL,
  id uuid NOT NULL,
  item_id text,
  person_id text NOT NULL,
  work_day date NOT NULL,
  minutes integer NOT NULL CHECK(minutes BETWEEN 0 AND 1440),
  details jsonb NOT NULL,
  PRIMARY KEY(workspace_id,id),
  FOREIGN KEY(workspace_id,project_id) REFERENCES projects(workspace_id,id),
  FOREIGN KEY(workspace_id,project_id,item_id) REFERENCES project_items(workspace_id,project_id,id)
);
CREATE INDEX IF NOT EXISTS bookings_by_day ON project_bookings(workspace_id,person_id,work_day);
