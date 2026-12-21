package com.rehearsals.friends.domain;

import jakarta.persistence.Embeddable;
import java.io.Serializable;
import java.util.UUID;

@Embeddable
public class FriendshipId implements Serializable {

    private UUID requesterId;
    private UUID addresseeId;

    protected FriendshipId() {
    }

    public FriendshipId(UUID requesterId, UUID addresseeId) {
        this.requesterId = requesterId;
        this.addresseeId = addresseeId;
    }

    public UUID getRequesterId() {
        return requesterId;
    }

    public UUID getAddresseeId() {
        return addresseeId;
    }

    @Override
    public boolean equals(Object o) {
        return o instanceof FriendshipId other
                && requesterId.equals(other.requesterId)
                && addresseeId.equals(other.addresseeId);
    }

    @Override
    public int hashCode() {
        return 31 * requesterId.hashCode() + addresseeId.hashCode();
    }
}
