# Diario didattico — progetto ristorante

Questo documento riassume i principali passaggi del lavoro sul progetto, i prompt
usati come richieste di sviluppo, le verifiche effettuate e ciò che ho imparato.
Le richieste sono riportate in forma sintetica, non come trascrizione completa
della conversazione.

## 1. Orientarsi nel progetto e creare la struttura della pagina

**Prompt usato:** individuare il tag `<header>`, creare `Header.jsx` e
`Footer.jsx` in `src/components/`, correggere gli attributi HTML per JSX e
importare i componenti in `App.jsx`.

**Lavoro svolto:** la struttura condivisa della pagina è stata suddivisa in
componenti React riutilizzabili. In JSX l'attributo HTML `class` va scritto
`className`; i componenti React sono stati nominati con iniziale maiuscola.

**Osservazione e lezione:** separare header, contenuto e footer rende la pagina
più leggibile e permette di riutilizzare il layout tra le route.

## 2. Collegare React al backend

**Prompt usato:** leggere la documentazione degli endpoint e creare il client
Axios con base URL e interceptor JWT, poi aggiungere un service con operazioni
GET, POST, PUT e DELETE. La richiesta è stata poi precisata con:
«adatta quello che ti dico rispetto al mio progetto».

**Lavoro svolto:** gli endpoint sono stati verificati contro il backend reale,
anziché assumere nomi d'esempio come `/api/piatti`. Le collezioni del catalogo
sono prodotti e categorie:

- `GET /api/prodotti` e `GET /api/categorie` sono pubblici e paginati;
- le operazioni CRUD su prodotti e categorie sono disponibili sotto gli stessi
  percorsi e richiedono autorizzazione admin;
- `POST /api/auth/token` riceve `username` e `password` e imposta il cookie JWT;
- `POST /api/prenotazioni` e `POST /api/contatti` inviano richieste pubbliche;
- `GET /api/admin/session`, `/api/admin/prenotazioni` e
  `/api/admin/contatti` sono endpoint amministrativi.

Il service raccoglie tutte le pagine di prodotti e categorie. Il client
centralizza le richieste API; nel flusso browser l'autenticazione usa il cookie
JWT HttpOnly e la protezione CSRF.

**Osservazione e lezione:** i nomi dei campi e degli endpoint devono provenire
dal controller/DTO, non da supposizioni basate sull'interfaccia. Un service
centralizza gli URL e separa la comunicazione HTTP dai componenti.

## 3. Database Docker, credenziali e phpMyAdmin

**Prompt usati:** capire quali credenziali usare e come vedere le tabelle;
segnalare che `http://localhost/phpmyadmin` non si apriva; provare ad accedere
al database Docker dopo aver chiuso XAMPP; chiarire perché il backend falliva
senza il mapping `127.0.0.1:3307` e la differenza tra le variabili
`MARIADB_USER`/`MARIADB_PASSWORD` e le credenziali provate.

**Configurazione osservata nel Compose attuale:**

- MariaDB ascolta sulla porta `3306` dentro Docker; sull'host è pubblicata solo
  su `127.0.0.1:3307`.
- Il backend, dentro la rete Compose, si collega a `mariadb:3306`, non a
  `localhost:3307`.
- `MARIADB_DATABASE`, `MARIADB_USER` e `MARIADB_PASSWORD` configurano
  l'accesso dell'applicazione al database. `ADMIN_USERNAME` e
  `ADMIN_PASSWORD` sono invece le credenziali dello staff per il login web.
- Il file Compose corrente non dichiara un servizio phpMyAdmin. La pagina web
  di phpMyAdmin deve quindi essere fornita da XAMPP/Apache o da un servizio
  separato; avviare Apache non avvia né sostituisce MariaDB nel container.
- Per collegare phpMyAdmin alla MariaDB Docker, il server va configurato con
  host `127.0.0.1` e porta `3307`, usando le credenziali database del file
  `.env`.

**Osservazione e lezione:** `localhost` cambia significato in base a dove gira
il processo. Dal backend containerizzato si usa il nome del servizio Compose
(`mariadb`); da un programma avviato sul PC si usa la porta pubblicata
(`127.0.0.1:3307`). Le credenziali del database non sono quelle del login
admin. Modificare le variabili `.env` non equivale a effettuare il login web.
Inoltre, dopo l'inizializzazione di MariaDB, il volume persistente può
conservare gli utenti e le password precedenti: cambiare `.env` da solo non
aggiorna automaticamente gli account già memorizzati nel database.
Le credenziali e `JWT_SECRET` sono segreti: non vanno inseriti nel codice,
condivisi o riportati in questo documento.

## 4. Pagine pubbliche e routing

**Prompt usato:** eseguire lo Step 4 creando `HomePage.jsx`, `Login.jsx` e
`Register.jsx`, verificare i DTO e la presenza di React Router, aggiungere le
route `/`, `/login`, `/registrati` e il fallback.

**Lavoro svolto:** la Home mostra i prodotti attivi e gestisce caricamento,
errore e lista vuota; il login invia le credenziali all'endpoint reale e il
backend imposta il cookie JWT. La pagina di registrazione spiega che non è
disponibile una registrazione pubblica. Il `BrowserRouter` avvolge l'app.

**Osservazione e lezione:** l'endpoint di registrazione non esiste nel backend,
quindi non va simulato nel frontend. La UI deve descrivere la capacità reale
dell'API.

## 5. Protezione e dashboard admin

**Prompt usato:** eseguire lo Step 5 aggiungendo `ProtectedRoute`, `useLogout`
e una dashboard CRUD per prodotti e categorie, con conferma per eliminazione
e pulsante di uscita.

**Lavoro svolto:** la dashboard gestisce creazione, lettura, modifica ed
eliminazione, rispettando i campi dei DTO. Il form prodotto usa, tra gli altri,
`nome`, `sku`, `descrizione`, `immagineUrl`, `prezzo`, `giacenza`, `attivo` e
`categoriaId`; il form categoria usa `nome`, `descrizione` e `attivo`.
`ProtectedRoute` verifica la sessione sul backend; l'interceptor notifica il
Context quando una richiesta protetta riceve `401`. Il logout scade il cookie e
pulisce i dati privati dal Context.

**Osservazione e lezione:** la guardia frontend migliora la navigazione ma non
è un confine di sicurezza: ogni operazione deve essere autorizzata anche dal
backend. Nella prima versione la guardia controllava soltanto la presenza del
token; l'audit ha portato a verificarne la sessione sul backend.

## 6. Verificare il token e preparare Docker

**Prompt usati:** installare/preparare un browser Playwright e spiegare come
controllare la validità del token; poi eseguire lo Step 6: verificare Docker
Compose, Dockerfile, Nginx e API URL, provare la build locale, ricostruire lo
stack e controllare i container.

**Lavoro svolto e osservazioni:** la sessione può essere verificata tramite
`GET /api/admin/session`: una sessione valida risponde `204`, una sessione
assente o non valida `401`. Il JWT è in un cookie `HttpOnly`, quindi non è
leggibile da `localStorage` o dal JavaScript della pagina. Dura 15 minuti e il
backend verifica firma HS256, scadenza, issuer e audience.

La UI usa il percorso `/api`: in sviluppo Vite inoltra le richieste a
`http://localhost:8080`; nel container Nginx le inoltra a `backend:8081`.
Nginx usa il fallback `/index.html` per permettere il refresh delle route
React. Le porte host del Compose sono backend `8080`, frontend `8082`
(predefinita) e database `3307`, tutte legate a loopback; in sviluppo Vite usa
`5173`.

**Osservazione e lezione:** usare un percorso API relativo consente al browser
di chiamare la stessa origine della UI e lasciare che Vite o Nginx facciano da
proxy. Per verificare auth e CRUD, gli strumenti Network del browser mostrano
URL, metodo, payload, codice HTTP e header CSRF; non copiare o condividere i
valori dei cookie o token.

## 7. Centralizzare il caricamento con Context

**Prompt usato:** implementare uno stato globale React con Context, custom hook
e `Promise.all`; individuare le GET pubbliche e private nel service/backend,
caricarle all'avvio, migrare i componenti che effettuavano GET duplicate e
spiegare il flusso per gli appunti.

**Lavoro svolto:** `WebAppDataProvider` è montato sopra Router e app. Al primo
render `App` avvia una sola operazione di caricamento: prodotti e categorie
pubblici e verifica della sessione; prenotazioni e contatti admin vengono
richiesti solo se la sessione è valida. I
risultati vengono salvati insieme; il Context espone `loading`, `error` e i
metodi di ricaricamento/pulizia. `HomePage` e `AdminDashboard` leggono i dati
con `useWebAppData()`, il login ricarica dopo aver ricevuto il cookie JWT e le
operazioni CRUD ricaricano le collezioni.

**Osservazione e lezione:** `Promise.all` avvia le GET in parallelo e consente
di aggiornare lo stato in un unico passaggio. Un Provider evita richieste
duplicate tra componenti. La validità del cookie viene verificata dal backend;
i dati privati vanno rimossi al logout.

## 8. Audit e rafforzamento JWT

**Prompt usato:** eseguire un audit del sistema JWT, ispezionare i file
effettivamente presenti, valutare XSS/localStorage, scadenza e refresh,
`ProtectedRoute`, segreti, CORS e autorizzazioni; inizialmente chiedere un
piano senza modifiche. In seguito è stata scelta l'opzione di correggere tutti
i rilievi.

**Modifiche applicate:** il JWT è passato da `localStorage` a un cookie
`HttpOnly; Secure; SameSite=Strict`; le richieste mutative richiedono un token
CSRF; `ProtectedRoute` verifica la sessione sul backend; il logout scade il
cookie; la validazione JWT include issuer e audience. Le porte pubblicate dal
Compose sono state limitate a loopback e le origini/metodi CORS sono stati
ristretti.

**Osservazione e lezione:** HttpOnly impedisce alla pagina di leggere il JWT,
ma un XSS può ancora provare a compiere azioni tramite il browser. I cookie
automatici richiedono protezione CSRF. L'assenza di refresh token non è di per
sé una falla: qui comporta un nuovo login alla scadenza dell'access token,
limitando la durata del token a 15 minuti.

## Riferimenti del progetto

- [API e servizio](./03-service-e-api.md)
- [Frontend React/Vite](./04-frontend-react-vite.md)
- [Database e configurazione](./01-database-e-configurazione.md)
- [Configurazione Docker](./06-docker.md)
