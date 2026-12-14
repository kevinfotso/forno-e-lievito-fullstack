package com.ristorante.webapp.repository;


import com.ristorante.webapp.entity.Prodotto;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.math.BigDecimal;
import java.util.Optional;

public interface ProdottoRepository extends JpaRepository<Prodotto, Long> {

    Page<Prodotto> findByCategoriaId(Long categoriaId, Pageable pageable);

    Optional<Prodotto> findBySku(String sku);

    // Query JPQL per ricerca avanzata con filtri opzionali
    @Query("""
        SELECT p FROM Prodotto p JOIN p.categoria c
        WHERE (:nome IS NULL OR LOWER(p.nome) LIKE LOWER(CONCAT('%', :nome, '%')))
          AND (:categoriaId IS NULL OR c.id = :categoriaId)
          AND (:attivo IS NULL OR p.attivo = :attivo)
          AND (:prezzoMin IS NULL OR p.prezzo >= :prezzoMin)
          AND (:prezzoMax IS NULL OR p.prezzo <= :prezzoMax)
        """)
    Page<Prodotto> search(
            @Param("nome") String nome,
            @Param("categoriaId") Long categoriaId,
            @Param("attivo") Boolean attivo,
            @Param("prezzoMin") BigDecimal prezzoMin,
            @Param("prezzoMax") BigDecimal prezzoMax,
            Pageable pageable);
}
