import os
import psycopg

from pathlib import Path 
from dotenv import load_dotenv
from pgvector.psycopg import register_vector

BASE_DIR = Path(__file__).resolve().parent.parent.parent

load_dotenv(BASE_DIR/".env")

def connect_db():
    return psycopg.connect(os.environ["DATABASE_URL"])

def get_connection():
    conn = connect_db()

    try:
        register_vector(conn)
        return conn
    except Exception:
        conn.close()
        raise

def initialize_database():
    schema_path = Path(__file__).parent/"schema.sql"

    with connect_db() as conn:
        with conn.cursor() as cur:

            schema = schema_path.read_text(encoding = "utf-8")

            cur.execute(schema)

    print("Database Initialized Successfully !!")

if __name__ == "__main__":
    initialize_database()