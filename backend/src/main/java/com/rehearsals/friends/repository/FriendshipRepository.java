package com.rehearsals.friends.repository;

import com.rehearsals.friends.domain.Friendship;
import com.rehearsals.friends.domain.FriendshipId;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface FriendshipRepository extends JpaRepository<Friendship, FriendshipId> {

    @Query("select f from Friendship f where f.id.userId = :userId")
    List<Friendship> findAllByUserId(@Param("userId") UUID userId);

    /** Borra ambos sentidos de una amistad. */
    @Modifying
    @Query("""
            delete from Friendship f
             where (f.id.userId = :a and f.id.friendId = :b)
                or (f.id.userId = :b and f.id.friendId = :a)
            """)
    int deletePair(@Param("a") UUID a, @Param("b") UUID b);
}
