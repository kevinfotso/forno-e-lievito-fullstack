package com.ristorante.webapp.repository;

import com.ristorante.webapp.entity.Prenotazione;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.LocalDateTime;
import java.util.List;

public interface PrenotazioneRepository extends JpaRepository<Prenotazione, Long> {
    List<Prenotazione> findTop100ByOrderByRicevutaIlDesc();

    boolean existsByTipoOrdineAndDataOraAndNumeroTavolo(
            String tipoOrdine, LocalDateTime dataOra, String numeroTavolo);

    @Query("""
            select prenotazione.numeroTavolo
            from Prenotazione prenotazione
            where prenotazione.tipoOrdine = :tipoOrdine
              and prenotazione.dataOra = :dataOra
              and prenotazione.numeroTavolo is not null
            order by prenotazione.numeroTavolo
            """)
    List<String> findOccupiedTableNumbers(
            @Param("tipoOrdine") String tipoOrdine,
            @Param("dataOra") LocalDateTime dataOra);
}
