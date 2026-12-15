import os
import psycopg
from contextvars import ContextVar
from psycopg import sql

from pathlib import Path 
from dotenv import load_dotenv
from pgvector.psycopg import register_vector

BASE_DIR = Path(__file__).resolve().parent.parent.parent

load_dotenv(BASE_DIR/".env")
workspace = ContextVar("workspace", default=None)
SCHEMA_PATH = Path(__file__).with_name("schema.sql")

def connect_db():
    conn = psycopg.connect(os.environ["DATABASE_URL"])
    if workspace.get():
        try:
            schema = sql.Identifier(workspace.get())
            conn.execute(sql.SQL("SET search_path TO {}, public").format(schema))
            if conn.execute("SELECT current_schema()").fetchone()[0] != workspace.get():
                raise RuntimeError("Workspace schema unavailable")
        except Exception:
            conn.close()
            raise
    return conn

def get_connection():
    conn = connect_db()

    try:
        register_vector(conn)
        return conn
    except Exception:
        conn.close()
        raise

def prepare_workspace_schema(name):
    with connect_db() as conn:
        if conn.execute("SELECT to_regclass(%s)", (name + ".documents",)).fetchone()[0]:
            return
        conn.execute("CREATE EXTENSION IF NOT EXISTS vector")
        schema = sql.Identifier(name)
        conn.execute(sql.SQL("CREATE SCHEMA IF NOT EXISTS {}").format(schema))
        conn.execute(sql.SQL("SET LOCAL search_path TO {}, public").format(schema))
        conn.execute(SCHEMA_PATH.read_text(encoding="utf-8"))

def initialize_database():
    with connect_db() as conn:
        conn.execute(SCHEMA_PATH.read_text(encoding="utf-8"))

    print("Database Initialized Successfully !!")
