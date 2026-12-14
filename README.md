# Bistrot Sapori

Applicazione web per consultare il menu del ristorante, inviare richieste di
prenotazione e contattare lo staff. Lo stack usa HTML/CSS/JavaScript statici,
Spring Boot, MariaDB e Docker Compose; il frontend non usa React o Vite.

## Avvio con Docker Compose

Prerequisiti: Docker Desktop con Docker Compose.

1. Crea il file `.env` locale a partire dal modello e sostituisci **tutti** i
   valori segnaposto con password robuste:

   ```powershell
   Copy-Item .env.example .env
   notepad .env
   ```

   `.env` è escluso dal controllo versione. Non riutilizzare i valori
   dimostrativi del file `.env.example`.

2. Controlla la configurazione e avvia i servizi:

   ```powershell
   docker compose config
   docker compose up --build -d
   docker compose ps
   ```

3. Apri `http://localhost:8080`. Nginx serve il frontend statico e inoltra le
   richieste `/api/` al backend; MariaDB non espone una porta sull'host.

4. Per controllare i log o fermare i container:

   ```powershell
   docker compose logs -f backend
   docker compose down
   ```

   `docker compose down` conserva il volume MariaDB. **Non usare**
   `docker compose down --volumes` se vuoi mantenere i dati: rimuove il volume.

## Servizi containerizzati

- **mariadb** — MariaDB 11.4, health check e volume `mariadb_data`.
- **backend** — Spring Boot e Java 25 LTS, avviato solo quando MariaDB è healthy;
  immagine runtime non-root e controllo salute su `/actuator/health`.
- **frontend** — Nginx, file HTML/CSS/JS statici e reverse proxy delle API.

Il frontend usa richieste relative `/api/...` dentro Compose; con Live Server
su `localhost:5500` lo script usa l'API locale su `localhost:8081`.

## Database e dipendenze

Il backend usa il driver `org.mariadb.jdbc:mariadb-java-client`, gestito dal
BOM Spring Boot. URL, utente e password sono configurati tramite `DB_URL`,
`DB_USERNAME` e `DB_PASSWORD`. Gli starter Spring Web MVC, Data JPA,
Validation e Security restano invariati.

Il volume Compose parte con un database MariaDB nuovo. **I dati dell'eventuale
database MySQL precedente non vengono migrati automaticamente.** Prima di
riutilizzarli, fare un backup e pianificare una migrazione verificata. Per
rilasci persistenti, sostituire `spring.jpa.hibernate.ddl-auto=update` con
migrazioni database.

## Test

```powershell
mvn -f webapp\pom.xml test
```

I test backend usano H2 temporaneo; non sostituiscono il controllo runtime con
MariaDB. Dopo l'avvio di Docker, verificare `docker compose ps`, il menu, le
richieste e l'accesso staff. Le richieste di prenotazione rimangono in attesa di
conferma manuale.

L'area staff usa HTTP Basic: esporre il servizio tramite HTTPS negli ambienti
condivisi o di produzione. Le richieste memorizzano dati personali; definire
informativa, conservazione e cancellazione prima della pubblicazione.
