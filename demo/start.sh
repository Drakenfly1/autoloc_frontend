#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")"
api=${API_JAR:-../../autoloc_api/target/autoloc_api-0.0.1-SNAPSHOT.jar}
if [[ -z "${API_JAR:-}" && ! -f "$api" && -f api.jar ]]; then api="$PWD/api.jar"; fi
test -f "$api" || { echo "Indiquez le chemin absolu du JAR Spring Boot dans API_JAR"; exit 1; }
h2=${H2_JAR:-$PWD/h2.jar}
if ! test -f "$h2"; then
  curl -fsSL https://repo.maven.apache.org/maven2/com/h2database/h2/2.4.240/h2-2.4.240.jar -o "$h2"
fi
echo "29b70e427cc1c40cdc376283adbb0cc62853073797bb5fe5761f81fe73d57ce0  $h2" | sha256sum -c -
exec java -Dloader.path="$h2" -cp "$api" org.springframework.boot.loader.launch.PropertiesLauncher \
  --server.address=127.0.0.1 --server.port="${DEMO_PORT:-8081}" '--spring.datasource.url=jdbc:h2:mem:autoloc;MODE=MySQL' \
  --spring.datasource.driver-class-name=org.h2.Driver --spring.datasource.username=sa --spring.datasource.password= \
  --spring.jpa.hibernate.ddl-auto=create-drop --spring.jpa.defer-datasource-initialization=true \
  --spring.sql.init.mode=always --spring.sql.init.data-locations=file:./data.sql
