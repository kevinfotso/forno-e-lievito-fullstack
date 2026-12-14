FROM maven:3.10.2-eclipse-temurin-25-noble AS build

WORKDIR /workspace
COPY webapp/pom.xml webapp/pom.xml
RUN mvn -B -f webapp/pom.xml dependency:go-offline
COPY webapp/src webapp/src
RUN mvn -B -f webapp/pom.xml -DskipTests package

FROM eclipse-temurin:25-jre

RUN apt-get update \
    && apt-get install -y --no-install-recommends curl \
    && rm -rf /var/lib/apt/lists/* \
    && groupadd --system --gid 10001 app \
    && useradd --system --uid 10001 --gid app app

WORKDIR /app
COPY --from=build --chown=10001:10001 /workspace/webapp/target/webapp-*.jar /app/app.jar

USER 10001:10001
EXPOSE 8081

HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
    CMD curl --fail --silent http://127.0.0.1:8081/actuator/health || exit 1

ENTRYPOINT ["java", "-jar", "/app/app.jar"]
