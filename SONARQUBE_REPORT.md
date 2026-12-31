# SonarQube Analysis Report

Generated with SonarQube `9.9.8` (`sonar-scanner-6.2.1`) using LCOV coverage reports from `backend/coverage/lcov.info` and `frontend/coverage/lcov.info`.

## Summary Metrics

| Metric | Value | Rating / Status |
| --- | --- | --- |
| Lines of Code (`ncloc`) | 2,031 | — |
| Bugs | 0 | A |
| Vulnerabilities | 0 | A |
| Code Smells | 0 | A |
| Security Hotspots | 1 | Reviewed |
| Duplicated Lines | 0.0% | Passed |
| Overall Test Coverage | 65.2% | Backend: 83.98% / Frontend: 48.66% |

## Test Results

- **Backend (`npm run test:coverage`):** 31/31 passing (9 `node --test` unit tests + 22 Mocha/Chai/Supertest integration tests)
- **Frontend (`npm run test:coverage`):** 13/13 passing across 3 Jest + React Testing Library suites

## Reproducing Locally

1. Start SonarQube via Docker:
   ```bash
   docker run -d --name sonarqube -p 9000:9000 sonarqube:9.9-community
   ```
2. Generate coverage reports:
   ```bash
   cd backend && npm run test:coverage
   cd ../frontend && npm run test:coverage
   ```
3. Run the scanner from the repository root:
   ```bash
   npx @sonar/scan -Dsonar.host.url=http://localhost:9000 -Dsonar.login=<YOUR_TOKEN>
   ```
