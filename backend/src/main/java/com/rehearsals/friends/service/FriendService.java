package com.rehearsals.friends.service;

import com.rehearsals.bands.domain.MembershipStatus;
import com.rehearsals.bands.repository.BandMemberRepository;
import com.rehearsals.common.error.ApiProblemException;
import com.rehearsals.friends.api.FriendRequestsResponse;
import com.rehearsals.friends.api.FriendResponse;
import com.rehearsals.friends.domain.Friendship;
import com.rehearsals.friends.domain.FriendshipId;
import com.rehearsals.friends.domain.FriendshipStatus;
import com.rehearsals.friends.repository.FriendshipRepository;
import com.rehearsals.notifications.domain.NotificationType;
import com.rehearsals.notifications.service.NotificationService;
import java.util.Map;
import com.rehearsals.users.domain.User;
import com.rehearsals.users.repository.UserRepository;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Amigos con solicitud previa: quien pide queda pendiente hasta que el otro acepta.
 * Solo se puede pedir amistad a miembros de un grupo activo compartido.
 */
@Service
public class FriendService {

    private final FriendshipRepository friendships;
    private final UserRepository users;
    private final BandMemberRepository bandMembers;
    private final NotificationService notifications;

    public FriendService(
            FriendshipRepository friendships,
            UserRepository users,
            BandMemberRepository bandMembers,
            NotificationService notifications) {
        this.friendships = friendships;
        this.users = users;
        this.bandMembers = bandMembers;
        this.notifications = notifications;
    }

    @Transactional(readOnly = true)
    public List<FriendResponse> friends(UUID userId) {
        List<UUID> otherIds = friendships.findInvolving(userId, FriendshipStatus.ACCEPTED).stream()
                .map(f -> other(f, userId))
                .toList();
        return toResponses(otherIds);
    }

    @Transactional(readOnly = true)
    public FriendRequestsResponse requests(UUID userId) {
        List<UUID> incomingIds = friendships.findIncomingPending(userId).stream()
                .map(f -> f.getId().getRequesterId())
                .toList();
        List<UUID> outgoingIds = friendships.findOutgoingPending(userId).stream()
                .map(f -> f.getId().getAddresseeId())
                .toList();
        return new FriendRequestsResponse(toResponses(incomingIds), toResponses(outgoingIds));
    }

    /** Envía una solicitud. Si el otro ya te la había enviado, queda aceptada directamente. */
    @Transactional
    public void request(UUID userId, UUID targetId) {
        if (userId.equals(targetId)) {
            throw new ApiProblemException(
                    HttpStatus.BAD_REQUEST, "friend-self", "Invalid friend",
                    "FRIEND_SELF", "No puedes añadirte a ti mismo.");
        }
        users.findByIdAndDeletedAtIsNull(targetId).orElseThrow(() -> new ApiProblemException(
                HttpStatus.NOT_FOUND, "user-not-found", "User not found",
                "USER_NOT_FOUND", "Usuario no encontrado."));
        if (bandMembers.countSharedActiveBands(userId, targetId, MembershipStatus.ACTIVE) == 0) {
            throw new ApiProblemException(
                    HttpStatus.FORBIDDEN, "no-shared-band", "Forbidden",
                    "NO_SHARED_BAND", "Solo puedes añadir como amigos a miembros de tus grupos.");
        }
        Instant now = Instant.now();
        var existing = friendships.findBetween(userId, targetId);
        if (existing.isPresent()) {
            Friendship relation = existing.get();
            if (relation.getStatus() == FriendshipStatus.PENDING
                    && relation.getId().getRequesterId().equals(targetId)) {
                relation.accept(now);
                notifyAccepted(targetId, userId);
            }
            return;
        }
        friendships.save(new Friendship(new FriendshipId(userId, targetId), now));
        notifications.notify(List.of(targetId), NotificationType.FRIEND_REQUEST,
                Map.of("userId", userId, "name", nameOf(userId)));
    }

    /** Acepta una solicitud que te ha enviado otro usuario. */
    @Transactional
    public void accept(UUID userId, UUID requesterId) {
        Friendship relation = friendships.findById(new FriendshipId(requesterId, userId))
                .filter(f -> f.getStatus() == FriendshipStatus.PENDING)
                .orElseThrow(() -> new ApiProblemException(
                        HttpStatus.NOT_FOUND, "friend-request-not-found", "Not found",
                        "FRIEND_REQUEST_NOT_FOUND", "No hay ninguna solicitud pendiente de ese usuario."));
        relation.accept(Instant.now());
        notifyAccepted(requesterId, userId);
    }

    /** Comprueba que todos los ids son amigos aceptados del usuario. */
    @Transactional(readOnly = true)
    public void requireAcceptedFriends(UUID userId, Collection<UUID> candidateIds) {
        java.util.Set<UUID> friendIds = friendships.findInvolving(userId, FriendshipStatus.ACCEPTED).stream()
                .map(f -> other(f, userId))
                .collect(Collectors.toSet());
        if (!friendIds.containsAll(candidateIds)) {
            throw new ApiProblemException(
                    HttpStatus.FORBIDDEN, "not-a-friend", "Forbidden",
                    "NOT_A_FRIEND", "Solo puedes añadir a tus amigos aceptados.");
        }
    }

    /** Cancela una solicitud enviada, rechaza una recibida o quita una amistad. Idempotente. */
    @Transactional
    public void remove(UUID userId, UUID otherId) {
        friendships.findBetween(userId, otherId).ifPresent(friendships::delete);
    }

    private static UUID other(Friendship friendship, UUID userId) {
        FriendshipId id = friendship.getId();
        return id.getRequesterId().equals(userId) ? id.getAddresseeId() : id.getRequesterId();
    }

    private List<FriendResponse> toResponses(Collection<UUID> ids) {
        if (ids.isEmpty()) {
            return List.of();
        }
        Map<UUID, User> byId = users.findAllByIdInAndDeletedAtIsNull(ids).stream()
                .collect(Collectors.toMap(User::getId, Function.identity()));
        return ids.stream()
                .map(byId::get)
                .filter(java.util.Objects::nonNull)
                .map(FriendService::toResponse)
                .sorted((a, b) -> a.displayName().compareToIgnoreCase(b.displayName()))
                .toList();
    }

    private static FriendResponse toResponse(User user) {
        return new FriendResponse(
                user.getId(),
                user.getDisplayName(),
                user.getAvatarUpdatedAt(),
                user.getInstruments().stream().sorted().toList());
    }

    private void notifyAccepted(UUID requesterId, UUID acceptorId) {
        notifications.notify(List.of(requesterId), NotificationType.FRIEND_ACCEPTED,
                Map.of("userId", acceptorId, "name", nameOf(acceptorId)));
    }

    private String nameOf(UUID userId) {
        return users.findById(userId).map(User::getDisplayName).orElse("Alguien");
    }
}
