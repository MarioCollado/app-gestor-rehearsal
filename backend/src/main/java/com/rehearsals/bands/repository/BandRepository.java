package com.rehearsals.bands.repository;

import com.rehearsals.bands.domain.Band;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BandRepository extends JpaRepository<Band, UUID> {

    Optional<Band> findByIdAndDeletedAtIsNull(UUID id);

    List<Band> findAllByIdInAndDeletedAtIsNull(Collection<UUID> ids);
}
