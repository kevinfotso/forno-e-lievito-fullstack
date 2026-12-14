# 06 — Docker, MariaDB e frontend React

## Stato implementato

Compose orchestra tre servizi: MariaDB, backend Spring Boot e frontend
React/Vite servito da Nginx. Le porte pubblicate sono legate a `127.0.0.1`:
backend `8080`, frontend `8082` (configurabile con `FRONTEND_PORT`) e database
`3307`. Nginx serve il bundle React, inoltra `/api/` a `backend:8081` e usa il
fallback `/index.html` per le route React Router. MariaDB usa il volume
nominato `mariadb_data`.

In sviluppo il frontend Vite gira su `5173` e inoltra `/api` a
`http://localhost:8080`. L'accesso LAN o di produzione richiede un proxy TLS
configurato separatamente; non esporre direttamente il listener HTTP Nginx a
reti non fidate.

## File

- `compose.yaml` — servizi, credenziali d'ambiente, health check, rete e volume.
- `webapp/Dockerfile` — build Maven multi-stage su Java 21 e immagine JRE
  non-root con health check.
- `frontend/Dockerfile` e `frontend/nginx.conf` — immagine Nginx statica e
  reverse proxy verso il backend.
- `.dockerignore`, `.gitignore` e `.env.example` — riduzione del contesto e
  protezione delle variabili locali.

## Dipendenze Spring Boot e MariaDB

Nel `webapp/pom.xml` il connettore MySQL è stato sostituito con
`org.mariadb.jdbc:mariadb-java-client` in scope runtime. La versione è gestita
dal parent/BOM Spring Boot. Gli starter Data JPA, Web MVC, Validation e
Security restano invariati. Non è stato aggiunto `spring-boot-docker-compose`:
Compose avvia i servizi indipendentemente da Spring Boot.

`application.properties` usa una URL `jdbc:mariadb:` esternalizzabile e non
impone il driver o un dialect MySQL. L'immagine backend riceve `DB_URL`,
`DB_USERNAME`, `DB_PASSWORD`, `ADMIN_USERNAME` e `ADMIN_PASSWORD`.

## Avvio locale

1. Copiare `.env.example` in `.env` e sostituire tutti i valori di esempio con
   credenziali robuste. `.env` è ignorato da Git.
2. Verificare e avviare:

   ```powershell
   docker compose config
   docker compose up --build -d
   docker compose ps
   ```

3. Aprire `http://localhost:8082`. Per i log: `docker compose logs -f backend`.
4. Fermare con `docker compose down`. Non aggiungere `--volumes` se si vogliono
   conservare i dati MariaDB.

Compose attende che MariaDB sia healthy prima di avviare il backend. Nginx
dipende dall'avvio del backend. Il database e le porte HTTP sono pubblicati
solo in loopback. Il proxy inoltra le richieste API e supporta il cookie JWT
HttpOnly dell'area staff.

## Verifica e limiti

`mvn -f webapp/pom.xml test` verifica il backend con H2. Anche la configurazione
Compose è stata validata con `docker compose config`; la build e l'avvio dei
container sono stati verificati con `docker compose up -d --build` e
`docker compose ps`.

Il volume contiene un database MariaDB nuovo. Una migrazione dei dati dal
precedente MySQL richiede backup, prova di importazione e verifica di charset,
indici, vincoli e query; non viene effettuata automaticamente.

Prima di un rilascio:

- sostituire `ddl-auto=update` con migrazioni esplicite;
- usare HTTPS e un secret store per credenziali e password;
- definire backup/ripristino e conservazione dei dati personali;
- non versionare il file `.env` né inserire segreti nelle immagini.
