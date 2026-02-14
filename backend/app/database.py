"""Database configuration and session management."""
from sqlalchemy import create_engine, text
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
import os

# Database file location
DB_PATH = os.path.join(
    os.path.dirname(os.path.dirname(__file__)),
    'data',
    'typing.db'
)

# Create database URL
SQLALCHEMY_DATABASE_URL = f"sqlite:///{DB_PATH}"

# Create engine with WAL mode for better concurrency
engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={
        "check_same_thread": False,
        "timeout": 30
    },
    echo=False  # Set to True for SQL debugging
)

# Session factory
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Base class for models
Base = declarative_base()

# Dependency for FastAPI
def get_db():
    """Get database session for dependency injection."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def init_db():
    """Initialize database - create all tables."""
    # Import all models to ensure they're registered
    from app.models import user, session, achievement

    # Enable WAL mode for SQLite
    with engine.connect() as connection:
        connection.execute(text("PRAGMA journal_mode=WAL"))
        connection.commit()

    # Create tables
    Base.metadata.create_all(bind=engine)
    print(f"Database initialized at: {DB_PATH}")

    # Create auto-backup if database exists
    if os.path.exists(DB_PATH) and os.path.getsize(DB_PATH) > 0:
        try:
            from app.utils.backup import auto_backup_on_startup
            auto_backup_on_startup(DB_PATH)
        except Exception as e:
            print(f"Auto-backup skipped: {e}")
