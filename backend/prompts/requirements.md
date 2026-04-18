# File Generation Requirements

## Spring Boot Process
Always generate ALL of the following files:
1. `Model` — domain entity with `@Document`
2. `Repository` — interface extending `MongoRepository`
3. `Service` — business logic class with `@Service`
4. `Controller` — REST endpoints with `@RestController`
5. `application.properties` — MongoDB URI, server port, app name
6. `pom.xml` — dependencies: spring-boot-starter-web, spring-boot-starter-data-mongodb, lombok

## React Process
Always generate:
1. Form component (`.tsx`) — fields mapped to the process description
2. Matches the Spring Boot API endpoints for CRUD operations

## Both
- Every generated file must be complete and runnable without modification.
- Do not omit any layer even if it seems trivial.
