# 01 — Database e configurazione

## Stato implementato

Il backend usa il driver JDBC `org.mariadb.jdbc:mariadb-java-client`, gestito
dal BOM Spring Boot. URL, utente e password sono esternalizzati con `DB_URL`,
`DB_USERNAME` e `DB_PASSWORD`. In Compose il backend raggiunge il servizio
MariaDB tramite il nome DNS `mariadb`.

JPA aggiorna lo schema automaticamente in questa versione; i test usano invece
un database H2 temporaneo. Le entità comprendono categorie, prodotti, richieste
di prenotazione e richieste di contatto.

## Avvertenze

- Il volume Docker crea un database MariaDB nuovo; i dati di un database MySQL
  preesistente non vengono importati automaticamente.
- Prima del rilascio, sostituire `ddl-auto=update` con uno strumento di
  migrazione e predisporre backup e rollback.
- Usare secrets/secret store negli ambienti condivisi: `.env` è solo una
  soluzione locale e non deve essere versionato.
- Le richieste contengono dati personali: definire informativa e tempi di
  conservazione/cancellazione prima della pubblicazione.
