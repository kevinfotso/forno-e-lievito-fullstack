# 03 — Service e API REST

## Stato implementato

Le API di categorie e prodotti supportano lettura paginata, ricerca e filtri.
La lettura del catalogo è pubblica; le operazioni di creazione, modifica,
eliminazione e aggiornamento della disponibilità richiedono il ruolo admin
tramite cookie JWT nel browser, JWT Bearer per client API o HTTP Basic.

Sono inoltre disponibili:

- `POST /api/auth/token`: verifica le credenziali admin e imposta un cookie JWT
  valido 15 minuti. Il cookie è `HttpOnly`, `Secure`, `SameSite=Strict` e
  firmato con `JWT_SECRET` (almeno 32 byte); il token non viene restituito nel
  JSON.
- `GET /api/auth/csrf`: restituisce il token CSRF necessario alle richieste che
  modificano dati; il frontend lo invia nell'header `X-XSRF-TOKEN`.
- `POST /api/auth/logout`: scade il cookie JWT del browser.
- `POST /api/prenotazioni`: valida e salva una richiesta in stato `IN_ATTESA`.
- `POST /api/contatti`: valida e salva un messaggio.
- `GET /api/admin/prenotazioni` e `GET /api/admin/contatti`: espongono allo
  staff le 100 richieste più recenti.
- `GET /api/admin/session`: verifica le credenziali inserite nell'area staff.

Le richieste di prenotazione non sono confermate automaticamente: le regole di
capienza e disponibilità non sono state definite. Le credenziali admin e la
chiave JWT vengono fornite tramite variabili d'ambiente. Generare `JWT_SECRET`
con almeno 32 byte casuali (per esempio `openssl rand -base64 32`) e sostituire
il placeholder in `.env`; non riutilizzare il valore di esempio. In Docker il
backend è raggiungibile localmente su `http://localhost:8080`; la porta host
predefinita della UI containerizzata è `8082`.

Le API protette vanno esposte solo su HTTPS negli ambienti condivisi o di
produzione. Il Compose locale pubblica il frontend e il backend solo su
loopback; in produzione usare un proxy TLS e configurare le origini CORS
consentite per l'ambiente.

## Accesso al database da XAMPP

MariaDB gira nel container Docker ed è pubblicato solo sulla macchina locale
alla porta `3307` (la porta `3306` resta disponibile per l'eventuale MySQL di
XAMPP). Per phpMyAdmin aggiungere un server in
`C:\xampp\phpMyAdmin\config.inc.php` con host `127.0.0.1`, porta `3307` e
autenticazione `cookie`; usare database, utente e password definiti dalle
variabili `MARIADB_DATABASE`, `MARIADB_USER` e `MARIADB_PASSWORD` nel file
locale `.env`.

## Validazione

`mvn -f webapp/pom.xml test` verifica lettura pubblica, protezione delle
mutazioni e dell'area staff, persistenza delle richieste e preflight CORS del
frontend locale.
