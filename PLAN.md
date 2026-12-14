# Bistrot Sapori — stato dell'implementazione

## Scelte confermate

- Frontend HTML/CSS/JavaScript vanilla, collegato all'API Spring Boot esistente.
- MariaDB per lo sviluppo containerizzato tramite Docker Compose.
- Area staff protetta da login HTTP Basic configurato via ambiente.
- Le prenotazioni sono richieste da confermare manualmente.
- Docker Compose orchestra database MariaDB, backend Spring Boot e frontend statico Nginx.
- React/Vite resta rinviato al gate esplicito riportato sotto.

## Gate futuro: frontend React + Vite

**Stato: in attesa dell'utente.** Non iniziare la migrazione né lo sviluppo
frontend con React + Vite finché l'utente non avrà:

1. avviato Vite all'interno di `frontend/`; e
2. dato esplicita autorizzazione a procedere.

Fino a quel momento il frontend resta HTML/CSS/JavaScript vanilla. Non avviare
Vite né creare o modificare la configurazione React/Vite autonomamente.

## Funzionalità implementate

- Menu dinamico da API con ricerca, filtro categoria e disponibilità.
- Dettaglio piatto con descrizione, prezzo e URL immagine facoltativa.
- CRUD admin di categorie e prodotti, inclusa giacenza e visibilità.
- Richieste persistenti di prenotazione e contatto.
- Inbox staff con le 100 richieste più recenti di ciascun tipo.
- Validazione API, gestione errori e CORS per frontend locale.
- Container Docker per MariaDB, backend e frontend statico, con volume persistente e health check.

## Avvio e test

Vedere [README.md](./README.md) per prerequisiti, configurazione delle
variabili d'ambiente e comandi di avvio. Test backend:

```powershell
mvn -f webapp/pom.xml test
```

## Prima di un rilascio

- Usare HTTPS per le API protette e conservare credenziali in un secret store.
- Avviare Docker Desktop e verificare build, health check e flussi HTTP end-to-end.
- Pianificare e verificare la migrazione dei dati dal precedente MySQL a MariaDB.
- Sostituire `ddl-auto=update` con migrazioni database e definire i backup.
- Definire informativa e conservazione dei dati personali raccolti.
- Aggiungere regole di disponibilità/capienza solo dopo averle concordate.
- Pianificare protezione anti-spam per i moduli pubblici e gestione utenti/ruoli
  se serve più di un account admin.
