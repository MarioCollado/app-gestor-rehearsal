package com.rehearsals.users.service;

import com.rehearsals.auth.repository.RefreshTokenRepository;
import com.rehearsals.bands.domain.BandMember;
import com.rehearsals.bands.domain.BandRole;
import com.rehearsals.bands.domain.MembershipStatus;
import com.rehearsals.bands.repository.BandMemberRepository;
import com.rehearsals.common.error.ApiProblemException;
import com.rehearsals.friends.repository.FriendshipRepository;
import com.rehearsals.users.domain.User;
import com.rehearsals.users.repository.UserAvatarRepository;
import com.rehearsals.users.repository.UserRepository;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Borrado de cuenta: se anonimiza el usuario y se retira de sus grupos, amistades y sesiones. */
@Service
public class AccountService {

    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final BandMemberRepository bandMembers;
    private final RefreshTokenRepository refreshTokens;
    private final UserAvatarRepository avatars;
    private final FriendshipRepository friendships;

    public AccountService(
            UserRepository users,
            PasswordEncoder passwordEncoder,
            BandMemberRepository bandMembers,
            RefreshTokenRepository refreshTokens,
            UserAvatarRepository avatars,
            FriendshipRepository friendships) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.bandMembers = bandMembers;
        this.refreshTokens = refreshTokens;
        this.avatars = avatars;
        this.friendships = friendships;
    }

    @Transactional
    public void delete(UUID userId, String password) {
        User user = users.findByIdAndDeletedAtIsNull(userId).orElseThrow(() -> new ApiProblemException(
                HttpStatus.UNAUTHORIZED, "unauthorized", "Unauthorized", "UNAUTHORIZED", "Sesión no válida."));
        if (!passwordEncoder.matches(password, user.getPasswordHash())) {
            throw new ApiProblemException(
                    HttpStatus.FORBIDDEN, "password-incorrect", "Forbidden",
                    "PASSWORD_INCORRECT", "La contraseña no es correcta.");
        }
        List<BandMember> active = bandMembers.findByUserIdAndStatus(userId, MembershipStatus.ACTIVE);
        if (active.stream().anyMatch(m -> m.getRole() == BandRole.OWNER)) {
            throw new ApiProblemException(
                    HttpStatus.CONFLICT, "owner-must-transfer", "Conflict", "OWNER_MUST_TRANSFER",
                    "Transfiere la propiedad de tus grupos antes de eliminar la cuenta.");
        }
        Instant now = Instant.now();
        active.forEach(m -> m.leave(now));
        friendships.deleteInvolving(userId);
        avatars.deleteById(userId);
        refreshTokens.revokeAllForUser(userId, now);
        user.replaceInstruments(Set.of(), now);
        user.deleteAccount("eliminado-" + userId + "@deleted.invalid", now);
    }
}
