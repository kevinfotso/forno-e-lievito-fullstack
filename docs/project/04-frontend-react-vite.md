# 04 — Frontend

## Stato implementato

Il progetto include il frontend React/Vite in `frontend/` (avviabile in
sviluppo con `npm run dev` su `http://localhost:5173`) e la precedente UI
HTML/CSS/JavaScript vanilla in `frontend-old/`. React Router gestisce le pagine
pubbliche; Axios usa il percorso relativo `/api`.

In sviluppo, Vite inoltra `/api` a `http://localhost:8080`. Nel container, Nginx
inoltra `/api/` al servizio Compose `backend:8081`; il frontend è esposto sulla
porta host `8082` per impostazione predefinita. Il browser comunica quindi con
un’origine sola in entrambi i casi e non richiede CORS per le chiamate API.
Nginx usa inoltre il fallback `/index.html` per supportare il refresh delle
route React Router.

`WebAppDataProvider` avvolge l'app e centralizza il caricamento dei dati con
`Promise.all`: prodotti e categorie pubblici e una verifica della sessione
admin; prenotazioni e contatti vengono richiesti solo se la sessione è valida.
Le collezioni paginated di prodotti e
categorie vengono raccolte interamente dal service layer. `App` avvia il
caricamento una volta al montaggio; `HomePage` e `AdminDashboard` leggono i dati
dal custom hook `useWebAppData()` invece di duplicare le GET. Dopo le operazioni
CRUD il dashboard richiama il caricamento centralizzato per aggiornare i dati.

La pagina di accesso invia `username` e `password` a `POST /api/auth/token`; il
backend imposta un cookie JWT `HttpOnly`, `Secure` e `SameSite=Strict`, non
leggibile dal JavaScript e non conservato in `localStorage`. Axios invia i
cookie automaticamente e ottiene un token CSRF da `/api/auth/csrf` per ogni
richiesta che modifica dati, includendolo nell'header `X-XSRF-TOKEN`. Dopo il
login, il Provider verifica la sessione e ricarica le collezioni admin prima di
accedere a `/admin`.

La pagina `/registrati` informa che la registrazione pubblica non è disponibile:
gli account staff vengono configurati sul backend e non esiste un endpoint di
registrazione.

La route `/admin` usa `ProtectedRoute`, che mostra la dashboard solo dopo che
`GET /api/admin/session` ha verificato il cookie. Al logout il backend scade il
cookie e il Provider svuota le collezioni private. Se una richiesta protetta
riceve `401`, Axios notifica il Provider e la route torna al login. Il controllo
nel browser non sostituisce l'autorizzazione Spring Security, che resta il
confine di sicurezza effettivo.

Il cookie `HttpOnly` riduce il rischio che un XSS legga ed esfiltri il JWT, ma
non impedisce a uno script malevolo di eseguire azioni per conto dell'utente.
Per questo sono necessarie anche prevenzione XSS e protezione CSRF. Il token
scade dopo 15 minuti; non è implementato un refresh token e sarà necessario
effettuare di nuovo il login alla scadenza.

Il frontend include:

- `GET /api/categorie` e `GET /api/prodotti` per il catalogo;
- helper CRUD per categorie e prodotti, più POST di prenotazioni e contatti.

`POST /api/auth/token` scambia le credenziali admin per un cookie JWT valido 15
minuti. Il backend mantiene anche HTTP Basic per compatibilità con la UI vanilla;
le richieste mutative sono comunque protette da CSRF.

La richiesta di prenotazione è sottoposta a conferma manuale. Le porte `8080`
e `8082` del Compose sono pubblicate solo su loopback; la porta `5173` è
riservata al server di sviluppo Vite. Per l'accesso condiviso serve un proxy
TLS e una configurazione CORS adeguata all'ambiente.
