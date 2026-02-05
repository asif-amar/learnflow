# LearnFlow Backend

Backend API for LearnFlow built with Python (FastAPI) and Prisma.

## Stack
- **Runtime**: Python 3.10+
- **Framework**: FastAPI
- **Database**: PostgreSQL
- **ORM**: Prisma Client Python
- **Validation**: Pydantic

## Setup

1. **Create Virtual Environment**:
   ```bash
   python3 -m venv venv
   source venv/bin/activate
   ```

2. **Install Dependencies**:
   ```bash
   make install
   # Or: pip install -e .
   ```

3. **Generate Prisma Client**:
   ```bash
   make generate
   # Or: prisma generate
   ```

4. **Environment Variables**:
   Update `.env` with your PostgreSQL credentials.
   ```
   DATABASE_URL="postgresql://user:password@localhost:5432/learnflow?schema=public"
   ```

## Development

- **Run Server**:
  ```bash
  make dev
  ```
  The API will be available at http://localhost:8000.
  Docs at http://localhost:8000/docs.

- **Sync Database**:
  ```bash
  make db-push
  ```

- **Seed Database**:
  ```bash
  make db-seed
  ```
