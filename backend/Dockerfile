# Build multietapa: compila el JAR y luego lo ejecuta con una imagen JRE ligera.
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app
COPY pom.xml .
COPY src ./src
RUN mvn -B -DskipTests package

FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /app/target/rehearsals-backend-0.1.0-SNAPSHOT.jar app.jar
ENV JAVA_OPTS="-Xmx400m"
EXPOSE 10000
CMD ["sh", "-c", "java $JAVA_OPTS -jar app.jar"]
