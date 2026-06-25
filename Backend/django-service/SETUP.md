# Django Backend Setup Guide

## Prerequisites
- Python 3.13+
- pip (Python package manager)

## Installation

1. **Install Python dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

2. **Install setuptools (if needed):**
   ```bash
   pip install setuptools
   ```

## Running the Backend

### Option 1: Using SQLite (Development - No Database Required)
This is the easiest way to get started without needing PostgreSQL installed.

```bash
set USE_SQLITE=1
python manage.py runserver 0.0.0.0:8000
```

Or use this command directly:
```bash
$env:USE_SQLITE=1; python manage.py runserver 0.0.0.0:8000
```

The server will start at `http://localhost:8000`

### Option 2: Using PostgreSQL (Production)
If you have PostgreSQL installed and running:

```bash
python manage.py runserver 0.0.0.0:8000
```

Configure database connection using environment variables:
- `DB_ENGINE`: Database engine (default: django.db.backends.postgresql)
- `DB_NAME`: Database name (default: medico_legal_system)
- `DB_USER`: Database user (default: postgres)
- `DB_PASSWORD`: Database password (default: postgres)
- `DB_HOST`: Database host (default: localhost)
- `DB_PORT`: Database port (default: 5432)

## Database Migration (Optional)

If you're using SQLite and want to apply migrations:

```bash
set USE_SQLITE=1
python manage.py migrate
```

## Creating a Superuser (Optional)

```bash
set USE_SQLITE=1
python manage.py createsuperuser
```

## Troubleshooting

### Missing Dependencies
If you encounter `ModuleNotFoundError`, ensure all packages from `requirements.txt` are installed:
```bash
pip install -r requirements.txt
```

### psycopg2 Import Error
If using PostgreSQL and psycopg2 fails, ensure it's installed:
```bash
pip install psycopg2-binary>=2.9.10
```

### Port Already in Use
If port 8000 is already in use, specify a different port:
```bash
python manage.py runserver 0.0.0.0:8001
```

### pkg_resources Error
Ensure setuptools is installed:
```bash
pip install setuptools
```

## Notes

- The backend now defaults to SQLite for development convenience
- For production, configure PostgreSQL and set the appropriate environment variables
- The system checks will validate your Django setup on startup
- CORS is enabled for all origins in development mode
