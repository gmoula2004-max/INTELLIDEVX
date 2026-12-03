from typing import Generator
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker, Session
from app.core.config import settings

# Create SQLAlchemy Engine for PostgreSQL with psycopg driver
# pool_pre_ping checks connectivity before handing out connections
# connect_timeout prevents indefinite hangs if PostgreSQL is offline
engine = create_engine(
    settings.DATABASE_URL,
    connect_args={"connect_timeout": 3},
    pool_pre_ping=True,
    echo=False
)

# Session factory for handling database transactions
SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)

# Declarative base for ORM models
Base = declarative_base()


def get_db() -> Generator[Session, None, None]:
    """
    FastAPI dependency that provides a database session per request
    and ensures it is properly closed after completion.
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
