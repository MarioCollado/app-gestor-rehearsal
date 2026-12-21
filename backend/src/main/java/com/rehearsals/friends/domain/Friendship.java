package com.rehearsals.friends.domain;

import jakarta.persistence.Column;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "friendships")
public class Friendship {

    @EmbeddedId
    private FriendshipId id;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected Friendship() {
    }

    public Friendship(FriendshipId id, Instant createdAt) {
        this.id = id;
        this.createdAt = createdAt;
    }

    public FriendshipId getId() {
        return id;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
