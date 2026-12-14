package com.ristorante.webapp.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "richieste_contatto")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RichiestaContatto {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 120)
    private String nome;

    @Column(nullable = false, length = 254)
    private String email;

    @Column(nullable = false, length = 2000)
    private String messaggio;

    @Column(nullable = false, updatable = false)
    private LocalDateTime ricevutaIl;

    @PrePersist
    protected void onCreate() {
        ricevutaIl = LocalDateTime.now();
    }
}
