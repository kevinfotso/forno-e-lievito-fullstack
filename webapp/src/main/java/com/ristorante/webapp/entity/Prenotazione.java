package com.ristorante.webapp.entity;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(
        name = "prenotazioni",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_prenotazione_data_tavolo",
                columnNames = {"data_ora", "numero_tavolo"}))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Prenotazione {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 120)
    private String nome;

    @Column(nullable = false, length = 254)
    private String email;

    @Column(nullable = false, length = 30)
    private String telefono;

    @Column(name = "data_ora", nullable = false)
    private LocalDateTime dataOra;

    @Column(nullable = false)
    private Integer persone;

    @Builder.Default
    @Column(name = "tipo_ordine", nullable = false, length = 20,
            columnDefinition = "varchar(20) default 'TAVOLO' not null")
    private String tipoOrdine = "TAVOLO";

    @Column(name = "numero_tavolo", length = 10)
    private String numeroTavolo;

    @Column(name = "dettaglio_ordine", columnDefinition = "TEXT")
    private String dettaglioOrdine;

    @Column(name = "totale_stimato", precision = 10, scale = 2)
    private BigDecimal totaleStimato;

    @Column(length = 1000)
    private String note;

    @Column(nullable = false, length = 20)
    private String stato;

    @Column(nullable = false, updatable = false)
    private LocalDateTime ricevutaIl;

    @PrePersist
    protected void onCreate() {
        ricevutaIl = LocalDateTime.now();
    }
}
