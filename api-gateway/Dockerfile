FROM eclipse-temurin:21-jdk AS build
WORKDIR /workspace
COPY . .
RUN sed -i 's/\r$//' mvnw && chmod +x mvnw && ./mvnw -B -DskipTests package

FROM eclipse-temurin:21-jre
WORKDIR /app
RUN useradd --system --uid 10001 --no-create-home appuser
COPY --from=build /workspace/target/api-gateway-0.0.1-SNAPSHOT.jar /app/app.jar
USER 10001
EXPOSE 3000
ENTRYPOINT ["java", "-jar", "/app/app.jar"]