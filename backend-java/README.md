# MediPOS AI — Java 21 + Spring Boot + MongoDB Atlas Backend

Phase 1 & Phase 2 foundation for **MediPOS AI** using **Java 21**, **Spring Boot 3.4.3**, **Spring Data MongoDB**, **Spring Security**, **Bean Validation**, and **MongoDB Atlas** (`medipos` database).

## Environment Variables
Set `MONGODB_URI` in your environment before running:

```powershell
$env:MONGODB_URI="mongodb+srv://<username>:<password>@<cluster-url>/medipos?retryWrites=true&w=majority"
$env:SERVER_PORT="8080"
$env:CORS_ALLOWED_ORIGINS="http://localhost:5173,http://localhost:3000"
```

## Run
```powershell
cd d:\MediPOS\backend-java
mvn test
mvn spring-boot:run
```

## Phase 1 & Phase 2 Endpoints
- `GET  /api/v1/health` — Backend & MongoDB Atlas live ping check
- `POST /api/v1/medicines` — Create medicine (and optional initial batch, inventory, stock movement)
- `GET  /api/v1/medicines` — List medicines from MongoDB
- `GET  /api/v1/medicines/{id}` — Get medicine by MongoDB ObjectId
