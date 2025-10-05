# Repo Guardian Backend Dockerfile
FROM python:3.11-slim

WORKDIR /app
RUN apt-get update && apt-get install -y \
    libpango-1.0-0 \
    libharfbuzz0b \
    libcairo2 \
    libgdk-pixbuf-xlib-2.0-0 \
    libpangoft2-1.0-0 \
    libpangocairo-1.0-0 \
    libgirepository-1.0-1 \
    libglib2.0-0 \
    libgobject-2.0-0 \
    git \
    && rm -rf /var/lib/apt/lists/*

# Install uv package manager
RUN pip install uv

# Copy project configuration
COPY pyproject.toml uv.lock ./

# Install dependencies
RUN uv pip install --system --editable .

# Copy application code
COPY . .

# Expose port
EXPOSE 8000

# Command to run the application
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
