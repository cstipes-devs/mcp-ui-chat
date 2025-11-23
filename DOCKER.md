# Docker Setup for MCP Chat

This guide will help you run the MCP Chat application locally using Docker Compose.

## Prerequisites

- [Docker](https://docs.docker.com/get-docker/) (version 20.10 or higher)
- [Docker Compose](https://docs.docker.com/compose/install/) (version 2.0 or higher)
- At least one AI provider API key (Anthropic Claude or Groq recommended)

## Quick Start

### 1. Set up environment variables

Copy the example environment file and configure it with your API keys:

```bash
cp .env.docker.example .env
```

Edit `.env` and add your API keys. At minimum, you need one of:
- `ANTHROPIC_API_KEY` - For Claude models (recommended)
- `GROQ_API_KEY` - For Qwen models

Example:
```bash
ANTHROPIC_API_KEY=sk-ant-xxxxxxxxxxxxx
GROQ_API_KEY=gsk_xxxxxxxxxxxxx
```

### 2. Build and start the services

```bash
docker compose up -d
```

This will:
- Build the Next.js application
- Start a PostgreSQL database
- Run database migrations
- Start the application on port 3000

### 3. Access the application

Open your browser and navigate to:
```
http://localhost:3000
```

## Common Commands

### Start services
```bash
docker compose up -d
```

### Stop services
```bash
docker compose down
```

### View logs
```bash
# All services
docker compose logs -f

# Specific service
docker compose logs -f app
docker compose logs -f db
```

### Rebuild after code changes
```bash
docker compose up -d --build
```

### Stop and remove all data
```bash
docker compose down -v
```

### Access the database
```bash
docker compose exec db psql -U mcp_user -d mcp_chat
```

### Run database migrations manually
```bash
docker compose run --rm migrate
```

## Configuration

### Environment Variables

All configuration is done through the `.env` file. Key variables:

#### Database
- `POSTGRES_USER` - Database username (default: mcp_user)
- `POSTGRES_PASSWORD` - Database password (default: mcp_password)
- `POSTGRES_DB` - Database name (default: mcp_chat)
- `POSTGRES_PORT` - Database port (default: 5432)

#### Application
- `APP_PORT` - Application port (default: 3000)

#### AI Providers
- `ANTHROPIC_API_KEY` - Anthropic Claude API key
- `GROQ_API_KEY` - Groq API key
- `OPENAI_API_KEY` - OpenAI API key (optional)
- `XAI_API_KEY` - X.AI API key (optional)
- `GOOGLE_GENERATIVE_AI_API_KEY` - Google AI API key (optional)

### Custom Ports

To run the application on a different port:

```bash
# In .env
APP_PORT=8080
```

Then access at `http://localhost:8080`

## Troubleshooting

### Port already in use

If port 3000 is already in use, change `APP_PORT` in `.env`:

```bash
APP_PORT=3001
```

### Database connection issues

Check database health:
```bash
docker compose ps
docker compose logs db
```

### Application not starting

Check application logs:
```bash
docker compose logs app
```

### Clear all data and restart

```bash
docker compose down -v
docker compose up -d --build
```

### Permission issues on Linux

If you encounter permission issues with volumes:

```bash
sudo chown -R $USER:$USER .
```

## Development vs Production

This Docker setup is optimized for local development and testing. For production deployments:

1. Use a managed PostgreSQL service (like Neon, AWS RDS, etc.)
2. Use proper secrets management for API keys
3. Set up proper monitoring and logging
4. Use a reverse proxy (nginx, Caddy) with SSL/TLS
5. Consider using container orchestration (Kubernetes, Docker Swarm)

## Architecture

The Docker setup includes:

1. **PostgreSQL Database** (`db` service)
   - Stores chat history and messages
   - Data persisted in `postgres_data` volume
   - Automatically initialized with schema

2. **Migration Service** (`migrate` service)
   - Runs database migrations on startup
   - Ensures schema is up to date
   - Exits after completion

3. **Next.js Application** (`app` service)
   - Serves the web interface
   - Handles API requests
   - Connects to MCP servers
   - Integrates with AI providers

All services are connected via a `mcp-network` bridge network.

## Notes

- Chat history is persisted in the PostgreSQL database
- API keys can also be configured in the web UI (stored in browser localStorage)
- The application requires internet access to communicate with AI provider APIs
- Daytona SDK features (for MCP sandboxes) require additional configuration

## Support

For issues or questions:
- Check the [main README](./README.md)
- Review Docker Compose logs
- Ensure all environment variables are set correctly
- Verify API keys are valid
