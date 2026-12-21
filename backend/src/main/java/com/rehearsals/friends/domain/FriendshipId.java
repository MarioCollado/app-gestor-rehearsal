package com.rehearsals.friends.domain;

import jakarta.persistence.Embeddable;
import java.io.Serializable;
import java.util.UUID;

@Embeddable
public class FriendshipId implements Serializable {

    private UUID userId;
    private UUID friendId;

    protected FriendshipId() {
    }

    public FriendshipId(UUID userId, UUID friendId) {
        this.userId = userId;
        this.friendId = friendId;
    }

    public UUID getUserId() {
        return userId;
    }

    public UUID getFriendId() {
        return friendId;
    }

    @Override
    public boolean equals(Object o) {
        return o instanceof FriendshipId other
                && userId.equals(other.userId)
                && friendId.equals(other.friendId);
    }

    @Override
    public int hashCode() {
        return 31 * userId.hashCode() + friendId.hashCode();
    }
}
