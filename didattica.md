# Diario didattico — sviluppo full stack del ristorante

Questo documento descrive l'architettura attuale e riassume le richieste che
hanno guidato lo sviluppo. I prompt sono riportati in forma sintetica, non come
trascrizione letterale. L'obiettivo è capire come i dati attraversano
frontend, backend e database.

## Panoramica dell'architettura

```text
Browser
  |
  | React + JSX
  | React Router: /, /prenota, /login, /registrati, /admin, pagine legali
  | LanguageProvider + WebAppDataProvider
  v
Service layer (ristoranteService.js)
  |
  | Axios (client.js), baseURL "/api"
  | cookie JWT automatico + header CSRF sulle richieste mutative
  v
Proxy HTTP
  | sviluppo: Vite :5173 -> backend host :8080
  | Docker:   Nginx :8082 -> backend:8081
  v
Spring Boot
  | Spring Security: cookie JWT, CSRF, autorizzazioni e ruoli
  | @RestController -> DTO/validazione -> Service -> Mapper
  | Repository Spring Data JPA -> Entity
  v
MariaDB (servizio Compose "mariadb", porta interna 3306)
```

### Frontend

`frontend/src/main.jsx` monta l'applicazione dentro `LanguageProvider`,
`WebAppDataProvider` e `BrowserRouter`. `App.jsx` definisce le route e avvia il caricamento iniziale.
Componenti come `Header` e `Footer` costituiscono il layout; `HomePage`,
`Login`, `Register` e `AdminDashboard` rappresentano le pagine.

`WebAppDataContext.jsx` conserva prodotti, categorie e, quando la sessione
admin è valida, prenotazioni e contatti. `useWebAppData()` permette alle pagine
di leggere e ricaricare questi dati senza ripetere le stesse GET.

`LanguageProvider` espone `useLanguage()` e le traduzioni per `it`, `fr` ed
`en`. Il selettore nel `Header` aggiorna il Context senza ricaricare la pagina;
la scelta viene conservata in `localStorage` con la chiave
`forno_lievito_lang`. Il provider aggiorna anche la lingua del documento e il
titolo della pagina. Le pizze e gli ingredienti mock sono tradotti tramite i
loro ID; i contenuti di menu inseriti nel database restano nella lingua in cui
sono stati registrati, a meno che non corrispondano a una voce mock conosciuta.

`PizzaBuilder` raccoglie la base e gli ingredienti scelti; `Pizza3DViewer`
riceve la selezione e aggiorna il modello in modo condizionale. Il viewer usa
texture `CanvasTexture` procedurali per impasto, salsa e mozzarella, con mappe
diffuse, bump e roughness; `Stage` fornisce illuminazione d'ambiente e ombre di
contatto. Le guarnizioni hanno geometrie e materiali dedicati e, quando vengono
aggiunte, entrano con una breve animazione interpolata tramite `useFrame`. Il
render 3D è una rappresentazione visuale del configuratore: non sostituisce la
validazione degli ingredienti o dei prezzi lato applicazione.

### Comunicazione HTTP e autenticazione

`ristoranteService.js` raccoglie le operazioni HTTP e gli endpoint del dominio.
Usa l'istanza Axios centralizzata in `api/client.js`, che ha `baseURL: "/api"`.
Il browser invia automaticamente il cookie JWT `HttpOnly`; JavaScript non può
leggerne il valore. Per `POST`, `PUT`, `PATCH` e `DELETE`, Axios richiede un
token CSRF e lo invia nell'header `X-XSRF-TOKEN`. L'interceptor di risposta
notifica l'app se una richiesta protetta riceve `401`.

Il login invia `username` e `password` a `POST /api/auth/token`. Il backend
imposta il cookie JWT, valido 15 minuti. `ProtectedRoute` non si fida della
sola presenza di un valore nel browser: usa `GET /api/admin/session` e lascia
visualizzare `/admin` solo con una sessione valida. Il backend resta comunque
responsabile dell'autorizzazione effettiva.

### Backend e persistenza

I controller Spring (`@RestController`) ricevono richieste HTTP, applicano la
validazione dei DTO e delegano il lavoro ai service. Per esempio,
`ProdottoController` usa `ProdottoService`, che applica le regole del dominio,
usa mapper per tradurre DTO ed entity e interroga `ProdottoRepository`.
Spring Data JPA traduce le operazioni repository in query SQL. Le entity
`Prodotto`, `Categoria`, `Prenotazione` e `RichiestaContatto` rappresentano i
dati persistiti.

Spring Security controlla autenticazione e ruoli: le letture del catalogo sono
pubbliche, mentre l'area admin e le modifiche a prodotti/categorie richiedono
il ruolo `ADMIN`. Il token JWT è firmato con HS256 e il backend ne verifica
firma, scadenza, issuer e audience. Le credenziali e la chiave JWT provengono
dalle variabili d'ambiente, non da valori da copiare nel codice.

### Docker Compose e percorsi di rete

`compose.yaml` avvia tre servizi:

| Servizio | Funzione | Porta container | Porta host |
|---|---|---:|---:|
| `mariadb` | Database e volume persistente `mariadb_data` | 3306 | 3307 |
| `backend` | API Spring Boot, collegata a `mariadb:3306` | 8081 | 8080 |
| `frontend` | Bundle React servito da Nginx e proxy `/api/` | 80 | 8082 predefinita |

Le porte host sono legate a `127.0.0.1`. In sviluppo Vite usa la porta 5173 e
inoltra `/api` al backend su `localhost:8080`; in Docker Nginx inoltra `/api/`
al nome del servizio `backend` sulla porta 8081. Il backend attende che
MariaDB sia healthy. Il volume mantiene i dati anche quando i container
vengono ricreati. Per ambienti accessibili in rete serve un proxy TLS: il setup
locale Compose non configura HTTPS.

## Percorso di sviluppo

I prompt nella colonna sinistra sono sintesi delle richieste date durante il
lavoro. La colonna destra evidenzia cosa ho osservato e imparato sul flusso dei
dati.

| Fase e Prompt utilizzato | Cosa ho osservato e imparato (Flusso dati e architettura) |
|---|---|
| **1. Avvio dello stack Docker Compose.** Prompt: «Prepara il frontend React per Docker; verifica Compose, Dockerfile, Nginx e API URL; esegui la build e riavvia lo stack». | Compose coordina i servizi, ma ciascuno ha un indirizzo diverso a seconda del punto di vista: il browser usa le porte host (`8082`, `8080`, `3307`), mentre i container comunicano usando i nomi di servizio (`backend:8081`, `mariadb:3306`). MariaDB deve essere healthy prima che parta il backend. Il volume `mariadb_data` conserva i dati. phpMyAdmin è un'interfaccia separata: non è uno dei tre servizi nel Compose attuale. |
| **2. Componenti React modulari.** Prompt: «Individua `<header>`, crea `Header.jsx` e `Footer.jsx`; porta la struttura nella pagina React e importa i componenti in `App.jsx`». | La UI React è organizzata in componenti `.jsx` con nomi PascalCase. In JSX l'attributo HTML `class` diventa `className`. Il layout condiviso è separato dalle pagine; il vecchio frontend statico è conservato in `frontend-old/`, mentre l'app React si trova in `frontend/src/`. |
| **3. Axios e Service layer.** Prompt: «Controlla gli endpoint e i DTO reali; configura Axios con base URL e interceptor JWT; crea le funzioni GET, POST, PUT e DELETE». | I componenti non costruiscono URL né fanno direttamente le chiamate: delegano al service. Il service usa Axios con base URL relativa `/api`; in Docker o in sviluppo il proxy inoltra le richieste al backend corretto. La verifica del codice backend ha mostrato che il catalogo è composto da prodotti e categorie, non da endpoint d'esempio come `/api/piatti`. Axios gestisce inoltre il token CSRF per le richieste che modificano dati. |
| **4. Routing SPA e pagine pubbliche.** Prompt: «Crea Home, Login e Register; verifica i payload e configura `BrowserRouter`, `Routes` e `Route` per `/`, `/login`, `/registrati` e il fallback». | `BrowserRouter` gestisce la navigazione nel browser senza duplicare pagine HTML. La Home legge i prodotti dal Context. Il login invia le credenziali all'API; la pagina di registrazione spiega che il backend non offre una registrazione pubblica. Il fallback evita che una route sconosciuta lasci l'app senza pagina. |
| **5. JWT, route protetta e CRUD.** Prompt: «Aggiungi `ProtectedRoute`, logout e dashboard admin con GET, POST, PUT e DELETE; usa i campi dei DTO». | Dopo il login il backend imposta un cookie JWT `HttpOnly; Secure; SameSite=Strict`. La route protetta verifica `/api/admin/session`; il backend controlla comunque il ruolo `ADMIN` su ogni endpoint. La dashboard invia i dati di creazione e modifica tramite il service e ricarica le collezioni dopo una mutazione. Il logout scade il cookie e svuota i dati privati dal Context. |
| **6. Stato globale con Context e `Promise.all`.** Prompt: «Centralizza i GET iniziali con Context, custom hook e `Promise.all`; migra Home e dashboard per evitare chiamate duplicate». | All'avvio il Provider carica in parallelo prodotti, categorie e verifica della sessione. Se la sessione è valida, carica anche prenotazioni e contatti. Le risposte vengono raccolte nel Context; le pagine le leggono con `useWebAppData()`. Questo separa lo stato condiviso dalla UI e riduce richieste duplicate. Dopo login o CRUD i dati possono essere ricaricati dal Provider. |
| **7. Audit di sicurezza.** Prompt: «Analizza il sistema JWT, i rischi di `localStorage`, la scadenza, `ProtectedRoute`, segreti e CORS; proponi le correzioni prima di modificarlo». | L'audit ha evidenziato che uno script XSS può leggere un token in `localStorage`; per questo il token è stato spostato in un cookie HttpOnly e non è restituito nel JSON. I cookie inviati automaticamente dal browser richiedono protezione CSRF, quindi le richieste mutative includono un token CSRF. La validità non si decide guardando una stringa nel browser: la conferma arriva dal backend. CORS è limitato agli origin locali previsti e le porte Compose sono esposte solo su loopback. Il JWT scade dopo 15 minuti; non essendoci refresh token, alla scadenza serve un nuovo login. |
| **8. Interfaccia multilingue.** Prompt: «Rendi il sito disponibile in italiano, francese e inglese; salva la lingua scelta e traduci navigazione, pagine, configuratore e prenotazione». | Le traduzioni sono centralizzate in `i18n/translations.js`; `useLanguage()` fornisce lingua, setter e funzione `t()`. Poiché il Context aggiorna i componenti React, la lingua cambia subito senza un reload. `localStorage` conserva la preferenza tra le visite. Anche formati di data e prezzo, contenuti mock e testi delle pagine legali seguono la lingua selezionata. I dati arbitrari provenienti dal database non possono essere tradotti automaticamente dal frontend se l'API non fornisce varianti linguistiche. |

## Flusso completo di una richiesta di catalogo

1. `HomePage` legge `prodotti` dal Context.
2. Se serve caricare o ricaricare i dati, il Provider chiama `getAllProdotti()`
   nel service.
3. Il service usa Axios per fare `GET /api/prodotti`; il proxy inoltra la
   richiesta a Spring Boot.
4. `ProdottoController` legge filtri e paginazione e chiama `ProdottoService`.
5. Il service interroga `ProdottoRepository`; JPA legge le entity da MariaDB e
   il mapper restituisce DTO paginati.
6. La risposta attraversa Axios e il service fino al Provider, che aggiorna lo
   stato. React ridisegna i componenti che consumano il Context.

Per una modifica admin il flusso è simile, ma la richiesta mutativa include il
token CSRF; Spring Security verifica cookie JWT e ruolo prima che controller e
service possano modificare i dati.

## Percorso di prenotazione e asporto

`PrenotazionePage` permette di scegliere tra ritiro da asporto e servizio al
tavolo. Per l'asporto si sceglie una data e una finestra di ritiro ogni 15
minuti; per il servizio al tavolo `FloorPlanSelector` mostra dieci tavoli in
tre zone, filtrati per capienza e disponibilità ottenuta dall'endpoint
`GET /api/prenotazioni/tavoli-occupati`. Il ristorante conferma comunque la
richiesta dopo averla ricevuta.

Il backend accetta `nome`, `email`, `telefono`, `dataOra`, `persone`, `note`,
`tipoOrdine`, `numeroTavolo`, `dettaglioOrdine` e `totaleStimato`. Le vecchie
richieste senza `tipoOrdine` restano compatibili e vengono trattate come
prenotazioni al tavolo; per l'asporto il numero del tavolo viene ignorato. Il
totale è memorizzato come `BigDecimal`, mentre i dettagli delle pizze hanno una
colonna `TEXT`. Il frontend interroga `GET
/api/prenotazioni/tavoli-occupati?data=...&ora=...`; il backend restituisce le
tavole già associate a prenotazioni per quello slot. Anche il `POST` controlla
che il tavolo non sia già occupato prima di salvarlo; un vincolo univoco sul
timestamp e sul numero tavolo protegge anche da invii simultanei. Per l'asporto
il client invia `persone: 1`, perché il DTO richiede un valore positivo anche
senza una prenotazione al tavolo. Le note libere del cliente restano nel campo
`note` separato.

## Endpoint principali

- Catalogo pubblico: `GET /api/prodotti`, `GET /api/categorie`.
- CRUD admin: `/api/prodotti` e `/api/categorie` con i metodi consentiti dal
  controller e autorizzati da Spring Security.
- Autenticazione: `POST /api/auth/token`, `GET /api/admin/session`,
  `POST /api/auth/logout`.
- Richieste pubbliche: `POST /api/prenotazioni`, `POST /api/contatti`.
- Collezioni staff: `GET /api/admin/prenotazioni`,
  `GET /api/admin/contatti`.

## Concetti chiave imparati

- **Separazione delle responsabilità:** componenti React presentano i dati;
  service frontend compongono le chiamate HTTP; controller, service e
  repository backend gestiscono API, logica e persistenza.
- **Contratti condivisi:** payload e campi devono corrispondere ai DTO backend.
  Per esempio, un prodotto riceve `categoriaId`, non l'oggetto categoria
  completo.
- **Rete e deployment:** `localhost` dal browser non è la stessa cosa del nome
  host usato all'interno della rete Docker.
- **Sicurezza a livelli:** `ProtectedRoute` migliora la navigazione, ma il
  controllo reale resta Spring Security. HttpOnly riduce l'esposizione del JWT
  a JavaScript, mentre la protezione CSRF difende le richieste con cookie.
- **Segreti:** non inserire in questo file credenziali, valori di `.env` o
  token. Le variabili d'ambiente configurano il database, l'utente admin e la
  chiave di firma JWT.
