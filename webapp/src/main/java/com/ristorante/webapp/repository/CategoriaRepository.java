package com.ristorante.webapp.repository;

import com.ristorante.webapp.entity.Categoria;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.repository.*;
import java.util.Optional;


public interface CategoriaRepository extends JpaRepository<Categoria, Long> {

    // Spring genera: SELECT * FROM categorie WHERE nome LIKE %?% AND attivo = ?
    Page<Categoria> findByNomeContainingIgnoreCaseAndAttivo(String nome, Boolean attivo, Pageable pageable);

    Page<Categoria> findByNomeContainingIgnoreCase(String nome, Pageable pageable);

    Optional<Categoria> findByNomeIgnoreCase(String nome);

    boolean existsByNomeIgnoreCase(String nome);

    @Query("SELECT c FROM Categoria c LEFT JOIN FETCH c.prodotti WHERE c.id = :id")
    Optional<Categoria> findByIdWithProdotti(Long id);
}
