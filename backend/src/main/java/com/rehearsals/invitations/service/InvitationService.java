package com.rehearsals.invitations.service;

import com.rehearsals.bands.domain.BandMember;
import com.rehearsals.bands.domain.BandRole;
import com.rehearsals.bands.domain.MembershipStatus;
import com.rehearsals.bands.repository.BandMemberRepository;
import com.rehearsals.bands.service.BandAccess;
import com.rehearsals.common.error.ApiProblemException;
import com.rehearsals.common.security.Hashing;
import com.rehearsals.invitations.api.CreatedInvitationResponse;
import com.rehearsals.invitations.domain.Invitation;
import com.rehearsals.invitations.domain.InvitationStatus;
import com.rehearsals.invitations.repository.InvitationRepository;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class InvitationService {

    private static final int MAX_PENDING_PER_BAND = 20;
    private static final Duration TTL = Duration.ofDays(7);
    private static final int CODE_LENGTH = 16;
    /** Alfabeto sin caracteres ambiguos (0/O, 1/I/L). 16 caracteres ≈ 80 bits de entropía. */
    private static final char[] ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789".toCharArray();

    private final InvitationRepository invitationRepository;
    private final BandMemberRepository memberRepository;
    private final BandAccess bandAccess;
    private final SecureRandom random = new SecureRandom();

    public InvitationService(
            InvitationRepository invitationRepository,
            BandMemberRepository memberRepository,
            BandAccess bandAccess) {
        this.invitationRepository = invitationRepository;
        this.memberRepository = memberRepository;
        this.bandAccess = bandAccess;
    }

    /** El código en claro se devuelve una única vez; en base de datos solo se guarda su hash. */
    @Transactional
    public CreatedInvitationResponse create(UUID bandId, UUID userId) {
        bandAccess.requireAdmin(bandId, userId);
        Instant now = Instant.now();
        long pending = invitationRepository.countByBandIdAndStatusAndExpiresAtAfter(
                bandId, InvitationStatus.PENDING, now);
        if (pending >= MAX_PENDING_PER_BAND) {
            throw new ApiProblemException(
                    HttpStatus.CONFLICT,
                    "too-many-pending-invitations",
                    "Too many pending invitations",
                    "TOO_MANY_PENDING_INVITATIONS",
                    "A band can have at most 20 pending invitations.");
        }

        String code = generateCode();
        Invitation invitation = new Invitation(
                UUID.randomUUID(),
                bandId,
                userId,
                Hashing.sha256Hex(code),
                now.plus(TTL),
                now);
        invitationRepository.save(invitation);
        return new CreatedInvitationResponse(code, invitation.getExpiresAt());
    }

    /**
     * Canjea un código. Comprueba membresía antes de consumir, para no quemar la invitación
     * de quien ya pertenece al grupo. El consumo posterior es atómico.
     */
    @Transactional
    public UUID accept(String rawCode, UUID userId) {
        String normalized = rawCode.trim().toUpperCase();
        Invitation invitation = invitationRepository.findByCodeHash(Hashing.sha256Hex(normalized))
                .orElseThrow(this::notAvailable);

        Instant now = Instant.now();
        if (invitation.getStatus() != InvitationStatus.PENDING || !invitation.getExpiresAt().isAfter(now)) {
            throw notAvailable();
        }

        UUID bandId = invitation.getBandId();
        BandMember existing = memberRepository.findByBandIdAndUserId(bandId, userId).orElse(null);
        if (existing != null && existing.getStatus() == MembershipStatus.ACTIVE) {
            throw new ApiProblemException(
                    HttpStatus.CONFLICT,
                    "already-member",
                    "Already a member",
                    "ALREADY_MEMBER",
                    "You already belong to this band.");
        }

        if (invitationRepository.consumeIfPending(invitation.getId(), userId, now) == 0) {
            throw notAvailable();
        }

        if (existing == null) {
            memberRepository.save(new BandMember(UUID.randomUUID(), bandId, userId, BandRole.MEMBER, now));
        } else {
            existing.rejoin(now);
        }
        return bandId;
    }

    private ApiProblemException notAvailable() {
        return new ApiProblemException(
                HttpStatus.NOT_FOUND,
                "invitation-not-available",
                "Invitation not available",
                "INVITATION_NOT_AVAILABLE",
                "The invitation code is invalid, expired or already used.");
    }

    private String generateCode() {
        StringBuilder code = new StringBuilder(CODE_LENGTH);
        for (int i = 0; i < CODE_LENGTH; i++) {
            code.append(ALPHABET[random.nextInt(ALPHABET.length)]);
        }
        return code.toString();
    }
}
