#!/bin/sh
set -e

# Regenerate Prisma client if needed (for dev mode with volume mounts)
if [ ! -d "src/generated/prisma" ] || [ ! -f "src/generated/prisma/index.js" ]; then
  echo "Generating Prisma client..."
  bunx prisma generate || {
    echo "Warning: Prisma generate failed, but continuing..."
  }
fi

# Execute the main command
exec "$@"
