# Sourced by the Docker entrypoint. Hosts such as Vercel's Neon integration provide the database as
# postgres://user:password@host/db, which the JDBC driver cannot read. Explicit SPRING_DATASOURCE_* settings win.
url="${DATABASE_URL_UNPOOLED:-${DATABASE_URL:-}}"
if [ -z "${SPRING_DATASOURCE_URL:-}" ] && [ -n "$url" ]; then
  rest="${url#*://}"
  credentials="${rest%@*}"
  location="${rest##*@}"
  export SPRING_DATASOURCE_URL="jdbc:postgresql://${location%%\?*}?sslmode=require"
  export SPRING_DATASOURCE_USERNAME="${credentials%%:*}"
  export SPRING_DATASOURCE_PASSWORD="${credentials#*:}"
fi
unset url rest credentials location
