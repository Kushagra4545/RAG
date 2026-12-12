Create Extension if not exists vector;

create table if not exists documents(
    id BIGINT generated always as identity PRIMARY KEY,
    file_name TEXT not null,
    file_hash text unique,
    total_pages INTEGER,
    created_at TIMESTAMPTZ default now()
);

create table if not exists chunks(
    id BIGINT GENERATED ALWAYS as identity PRIMARY KEY,
    document_id BIGINT NOT NULL 
    REFERENCES documents(id) ON DELETE CASCADE,

    chunk_index INTEGER NOT NULL,
    page_number INTEGER,
    content TEXT NOT NULL,
    embedding VECTOR(384) NOT NULL,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT now(),

    UNIQUE(document_id, chunk_index)
);