# Render membangun aplikasi dari sumber GitHub; tidak perlu Docker di laptop.
FROM maven:3.10.3-eclipse-temurin-21 AS build
WORKDIR /build
COPY backend/pom.xml ./pom.xml
COPY backend/src ./src
RUN mvn --batch-mode --no-transfer-progress --ignore-transitive-repositories -DskipTests package

FROM eclipse-temurin:21-jre-jammy
WORKDIR /app
COPY --from=build /build/target/ruang-awan-backend-0.1.0.jar ./ruang-awan.jar
USER 10001:10001
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app/ruang-awan.jar"]
