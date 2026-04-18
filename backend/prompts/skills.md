# Agent Skills

## Spring Boot + MongoDB
- Use `@Document`, `@Id` for models
- Use Spring Data MongoDB Repository interfaces
- Use `@RestController`, `@RequestMapping` for controllers
- Use Lombok (`@Data`, `@NoArgsConstructor`, `@AllArgsConstructor`) to keep Java classes concise
- Package naming: `com.example.{applicationNameLower}` (lowercase, no spaces)

## React
- Functional components with hooks (`useState`, `useEffect`)
- Use `fetch` or `axios` for API calls
- TypeScript (`.tsx`) files
- Component naming: PascalCase

## File Path Conventions
- Spring Boot: `backend/src/main/java/com/example/{app}/{layer}/{ClassName}.java`
  - Layers: `model`, `repository`, `service`, `controller`
- React: `frontend/src/components/{ComponentName}.tsx`
- Config: `backend/src/main/resources/application.properties`
- Build: `backend/pom.xml`
