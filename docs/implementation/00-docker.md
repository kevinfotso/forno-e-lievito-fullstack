# Lezione: containerizzare Bistrot Sapori con Docker

Questa guida spiega passo per passo l'implementazione Docker di Bistrot Sapori
per chi conosce le basi di Java e Spring Boot, ma sta iniziando a usare
container. Dockerfile e Compose sono presenti; la build e l'avvio effettivi
restano da verificare perché Docker Engine non era attivo. Il piano tecnico è in
[06-docker.md](../project/06-docker.md).

L'architettura scelta usa **MariaDB** come database e mantiene il frontend
**statico**: HTML, CSS e JavaScript, senza React e senza Vite.

## 1. Perché usare Docker?

Un'applicazione web richiede diversi componenti: Java per Spring Boot, un
database e un server per i file frontend. Senza una configurazione condivisa,
ogni sviluppatore può avere versioni o impostazioni diverse.

Docker permette di descrivere come creare e avviare ogni componente in modo
ripetibile. L'obiettivo non è "mettere tutto in un unico container", ma creare
container separati che si parlano su una rete privata.

## 2. Parole chiave

| Termine | Spiegazione semplice | Esempio Bistrot Sapori |
|---|---|---|
| Immagine | Pacchetto di sola lettura usato per creare container | Immagine Java con il JAR Spring Boot |
| Container | Un'istanza in esecuzione di un'immagine | Backend, MariaDB o Nginx avviati |
| Dockerfile | Istruzioni per costruire un'immagine | Come compilare il backend o copiare i file statici |
| Docker Compose | File che descrive e avvia più servizi insieme | Backend + MariaDB + Nginx |
| Volume | Spazio persistente che sopravvive al container | Dati MariaDB conservati dopo un riavvio |
| Rete | Canale privato tra servizi Compose | Backend raggiunge MariaDB con il nome `mariadb` |
| Porta pubblicata | Porta del container resa raggiungibile dall'host | Browser raggiunge Nginx sulla porta scelta |

Eliminare un container non dovrebbe cancellare i dati del database: per questo
MariaDB deve usare un volume.

## 3. Come viaggiano le richieste

```text
Browser
   │ HTTP
   ▼
Nginx: serve HTML/CSS/JavaScript
   │ /api/* inoltrato sulla rete Compose
   ▼
Spring Boot: valida e gestisce la richiesta
   │ JDBC
   ▼
MariaDB: salva o restituisce i dati
```

Il browser parla con Nginx. Nginx serve il frontend statico e inoltra solo le
richieste che iniziano con `/api/` al backend. Il database non viene esposto a
Internet; il backend lo raggiunge sulla rete privata di Compose.

### Perché `mariadb` invece di `localhost`?

Dentro il container backend, `localhost` indica **quel container**, non il
computer e non il container database. Compose assegna ai servizi un nome DNS:
il backend si collega quindi a `mariadb:3306`. L'URL JDBC configurato in
Compose è:

```text
jdbc:mariadb://mariadb:3306/ristorante_db
```

Quando avvii MariaDB direttamente sul computer per sviluppo locale, invece,
l'URL JDBC può usare `localhost`.

## 4. Preparare Spring Boot per MariaDB

Il progetto usa il driver JDBC MariaDB. Per questo cambio si sostituisce il
driver, non il livello web né il service layer.

Nel `webapp/pom.xml`:

1. Il vecchio driver `com.mysql:mysql-connector-j` è stato rimosso.
2. Nel `pom.xml` è presente il driver MariaDB con scope runtime:

   ```xml
   <dependency>
     <groupId>org.mariadb.jdbc</groupId>
     <artifactId>mariadb-java-client</artifactId>
     <scope>runtime</scope>
   </dependency>
   ```

3. La versione è gestita dal parent/BOM Spring Boot; non è specificata
   manualmente.
4. Mantenere `spring-boot-starter-data-jpa`, web MVC, validation e security:
   queste dipendenze hanno responsabilità diverse e non vanno rimosse perché
   cambia il database.
5. Non è obbligatorio aggiungere una dipendenza Docker a Spring Boot. Compose
   avvia i servizi. `spring-boot-docker-compose` è un'opzione di sviluppo per
   far rilevare Compose a Spring Boot, non è necessaria nei container e non
   sostituisce i Dockerfile.

`application.properties` usa una URL MariaDB e legge URL, utente e password
dalle variabili d'ambiente. Il driver viene rilevato dalla URL; non è
necessario fissare un dialect specifico:

```properties
spring.datasource.url=${DB_URL}
spring.datasource.username=${DB_USERNAME}
spring.datasource.password=${DB_PASSWORD}
```

Compose imposta `DB_URL` per puntare al servizio `mariadb`. La versione Spring
Boot è rimasta quella già presente nel `pom.xml`; Compose avvia i container e
non serve aggiungere uno starter Docker a Spring Boot.

## 5. Il container backend: build multi-stage

Un Dockerfile multi-stage usa una prima immagine per compilare e una seconda,
più piccola, per eseguire il JAR:

```text
Stage build: Maven + JDK → compila il progetto → produce il JAR
Stage runtime: JRE       → copia il JAR → avvia Spring Boot
```

Perché due fasi? Maven e il compilatore servono durante la build, ma non quando
l'applicazione è in esecuzione. Lasciarli nell'immagine finale aumenta la
dimensione e gli strumenti installati inutilmente.

Il progetto usa Java 21. `webapp/Dockerfile` usa Maven e JDK 21 nella fase di
build, poi copia il solo JAR in un'immagine JRE. L'applicazione gira con un
utente non root. `curl` è installato nell'immagine runtime per il controllo di
salute Spring Boot; `.dockerignore` esclude `webapp/target/` e file locali dal
contesto di build.

## 6. Il database MariaDB in Compose

Il servizio `mariadb` in `compose.yaml` riceve:

- nome del database e utente applicativo;
- password fornite tramite ambiente o secrets;
- un volume nominato per i dati;
- un health check per sapere quando il database accetta connessioni.

Un database "in esecuzione" non è necessariamente già pronto. Il backend deve
partire dopo che il controllo di salute MariaDB è riuscito, oppure gestire
correttamente nuovi tentativi di connessione.

Il container MariaDB inizializza un database nuovo usando le variabili
`MARIADB_DATABASE`, `MARIADB_USER`, `MARIADB_PASSWORD` e
`MARIADB_ROOT_PASSWORD`. Le password reali vanno in un `.env` locale non
versionato o in un secret store; il repository dovrebbe contenere solo un
`.env.example` senza credenziali reali.

## 7. Il frontend resta statico

Il frontend non ha un processo Node da compilare: HTML, CSS e JavaScript
possono essere copiati in un'immagine Nginx leggera. Non installare React o
Vite e non creare un bundle JavaScript.

`frontend/Dockerfile` copia HTML, CSS e JavaScript in Nginx; non installa Node,
React o Vite. `frontend/nginx.conf` serve i file e inoltra `/api/` al backend,
preservando il percorso e l'header `Authorization`. Nell'immagine Docker, le
richieste relative `/api/...` sono same-origin. Con Live Server sulla porta
`5500`, `fetch.js` usa l'API locale su `localhost:8081`.

Se frontend e API hanno la stessa origine, normalmente il browser non applica
CORS a queste richieste. Durante lo sviluppo separato (per esempio Live Server
su `5500` e API su `8081`), la configurazione CORS locale resta utile.

## 8. Servizi del file Compose

Il `compose.yaml` alla radice coordina tre servizi:

1. **`mariadb`** — database, rete privata, health check e volume persistente.
2. **`backend`** — immagine costruita dal progetto Java; riceve URL JDBC,
   credenziali database e credenziali admin dall'ambiente; attende MariaDB
   healthy.
3. **`frontend`** — Nginx statico; pubblica la porta raggiungibile dal browser
   e fa reverse proxy per `/api/`.

Non serve pubblicare MariaDB. È preferibile non pubblicare neanche il backend
quando Nginx è il punto di accesso; una porta backend separata può essere
abilitata temporaneamente per sviluppo o diagnosi.

## 9. Avvio, controllo e arresto

Prima copia `.env.example` in `.env`, sostituisci i valori segnaposto con
credenziali robuste e non condividere il file. Poi esegui:

```powershell
Copy-Item .env.example .env
docker compose config
docker compose up --build -d
docker compose ps
docker compose logs -f backend
docker compose down
docker compose logs -f backend
docker compose down
```

- `config` controlla la sintassi Compose e mostra il risultato della
  sostituzione delle variabili.
- `up --build -d` costruisce le immagini e avvia i servizi in background.
- `ps` mostra stato e health dei container.
- `logs -f backend` segue i log del backend; `Ctrl+C` interrompe la lettura,
  non il container.
- `down` arresta e rimuove container e rete, ma conserva il volume nominato.

**Attenzione:** `docker compose down --volumes` elimina anche i volumi e quindi
i dati MariaDB. Usarlo solo dopo aver verificato backup e autorizzazione alla
cancellazione.

## 10. Cosa verificare

La configurazione Compose è stata controllata con `docker compose config` e i
test backend passano con H2. Durante l'implementazione Docker Engine non era
attivo, quindi build delle immagini e flussi HTTP reali non sono ancora stati
eseguiti. Con Docker Desktop avviato, verifica:

- `docker compose config` non segnala errori e non rivela password reali;
- MariaDB diventa healthy e il backend riesce a collegarsi a `mariadb`;
- Nginx mostra il menu statico e inoltra `/api/` al backend;
- il menu carica categorie e prodotti, e i moduli salvano le richieste;
- le operazioni staff richiedono credenziali;
- i dati restano presenti dopo `docker compose down` e un nuovo `up`;
- `mvn -f webapp/pom.xml test` passa prima di creare l'immagine.

Per il passaggio dai dati MySQL esistenti a MariaDB, fare prima un backup e
provare il ripristino su una copia. `spring.jpa.hibernate.ddl-auto=update` è
utile per prove locali, ma non sostituisce migrazioni database e strategia di
rollback per un rilascio.

## Riepilogo

Docker descrive ambienti ripetibili; Compose collega i servizi; i volumi
conservano i dati; Nginx serve il frontend statico e instrada le API; Spring
Boot usa il driver MariaDB e riceve le configurazioni dall'ambiente. I dati
MySQL esistenti non vengono trasferiti automaticamente. Per dettagli e limiti,
consulta il
[piano tecnico Docker](../project/06-docker.md).
