package com.rehearsals.friends.service;

import com.rehearsals.bands.domain.MembershipStatus;
import com.rehearsals.bands.repository.BandMemberRepository;
import com.rehearsals.common.error.ApiProblemException;
import com.rehearsals.friends.api.FriendResponse;
import com.rehearsals.friends.domain.Friendship;
import com.rehearsals.friends.domain.FriendshipId;
import com.rehearsals.friends.repository.FriendshipRepository;
import com.rehearsals.users.domain.User;
import com.rehearsals.users.repository.UserRepository;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Amigos. Solo se puede añadir a alguien con quien compartes al menos un grupo activo. */
@Service
public class FriendService {

    private final FriendshipRepository friendships;
    private final UserRepository users;
    private final BandMemberRepository bandMembers;

    public FriendService(
            FriendshipRepository friendships,
            UserRepository users,
            BandMemberRepository bandMembers) {
        this.friendships = friendships;
        this.users = users;
        this.bandMembers = bandMembers;
    }

    @Transactional(readOnly = true)
    public List<FriendResponse> list(UUID userId) {
        List<UUID> friendIds = friendships.findAllByUserId(userId).stream()
                .map(f -> f.getId().getFriendId())
                .toList();
        if (friendIds.isEmpty()) {
            return List.of();
        }
        return users.findAllByIdInAndDeletedAtIsNull(friendIds).stream()
                .map(FriendService::toResponse)
                .sorted((a, b) -> a.displayName().compareToIgnoreCase(b.displayName()))
                .toList();
    }

    @Transactional
    public void add(UUID userId, UUID friendId) {
        if (userId.equals(friendId)) {
            throw new ApiProblemException(
                    HttpStatus.BAD_REQUEST, "friend-self", "Invalid friend",
                    "FRIEND_SELF", "No puedes añadirte a ti mismo.");
        }
        users.findByIdAndDeletedAtIsNull(friendId).orElseThrow(() -> new ApiProblemException(
                HttpStatus.NOT_FOUND, "user-not-found", "User not found",
                "USER_NOT_FOUND", "Usuario no encontrado."));
        if (bandMembers.countSharedActiveBands(userId, friendId, MembershipStatus.ACTIVE) == 0) {
            throw new ApiProblemException(
                    HttpStatus.FORBIDDEN, "no-shared-band", "Forbidden",
                    "NO_SHARED_BAND", "Solo puedes añadir como amigos a miembros de tus grupos.");
        }
        Instant now = Instant.now();
        friendships.save(new Friendship(new FriendshipId(userId, friendId), now));
        friendships.save(new Friendship(new FriendshipId(friendId, userId), now));
    }

    @Transactional
    public void remove(UUID userId, UUID friendId) {
        friendships.deletePair(userId, friendId);
    }

    private static FriendResponse toResponse(User user) {
        return new FriendResponse(
                user.getId(),
                user.getDisplayName(),
                user.getAvatarUpdatedAt(),
                user.getInstruments().stream().sorted().toList());
    }
}
