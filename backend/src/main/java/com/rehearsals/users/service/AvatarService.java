package com.rehearsals.users.service;

import com.rehearsals.bands.domain.MembershipStatus;
import com.rehearsals.bands.repository.BandMemberRepository;
import com.rehearsals.common.error.ApiProblemException;
import com.rehearsals.users.domain.UserAvatar;
import com.rehearsals.users.repository.UserAvatarRepository;
import java.io.IOException;
import java.time.Instant;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
public class AvatarService {

    static final long MAX_BYTES = 2L * 1024 * 1024;

    private final UserAvatarRepository avatarRepository;
    private final UserService userService;
    private final BandMemberRepository bandMemberRepository;

    public AvatarService(
            UserAvatarRepository avatarRepository,
            UserService userService,
            BandMemberRepository bandMemberRepository) {
        this.avatarRepository = avatarRepository;
        this.userService = userService;
        this.bandMemberRepository = bandMemberRepository;
    }

    @Transactional
    public void upload(UUID userId, MultipartFile file) {
        if (file.isEmpty()) {
            throw problem(HttpStatus.BAD_REQUEST, "AVATAR_EMPTY", "La imagen está vacía.");
        }
        if (file.getSize() > MAX_BYTES) {
            throw problem(HttpStatus.PAYLOAD_TOO_LARGE, "AVATAR_TOO_LARGE", "La imagen supera 2 MB.");
        }
        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException ex) {
            throw problem(HttpStatus.BAD_REQUEST, "AVATAR_UNREADABLE", "No se pudo leer la imagen.");
        }
        String contentType = detectType(bytes);
        if (contentType == null) {
            throw problem(HttpStatus.BAD_REQUEST, "AVATAR_INVALID_FORMAT", "Solo se admiten imágenes JPEG o PNG.");
        }

        Instant now = Instant.now();
        avatarRepository.findById(userId).ifPresentOrElse(
                existing -> existing.replace(contentType, bytes, now),
                () -> avatarRepository.save(new UserAvatar(userId, contentType, bytes, now)));
        userService.markAvatarUpdated(userId, now);
    }

    /** Solo el propio usuario o alguien que comparte un grupo activo con él puede ver la foto. */
    @Transactional(readOnly = true)
    public UserAvatar find(UUID requesterId, UUID targetId) {
        boolean allowed = requesterId.equals(targetId)
                || bandMemberRepository.countSharedActiveBands(requesterId, targetId, MembershipStatus.ACTIVE) > 0;
        if (!allowed) {
            throw problem(HttpStatus.NOT_FOUND, "AVATAR_NOT_FOUND", "Foto no encontrada.");
        }
        return avatarRepository.findById(targetId)
                .orElseThrow(() -> problem(HttpStatus.NOT_FOUND, "AVATAR_NOT_FOUND", "Foto no encontrada."));
    }

    /** Tipo MIME según la cabecera real del fichero, o null si no es JPEG ni PNG. */
    static String detectType(byte[] bytes) {
        if (bytes.length >= 3 && (bytes[0] & 0xFF) == 0xFF && (bytes[1] & 0xFF) == 0xD8 && (bytes[2] & 0xFF) == 0xFF) {
            return "image/jpeg";
        }
        if (bytes.length >= 8 && (bytes[0] & 0xFF) == 0x89 && bytes[1] == 'P' && bytes[2] == 'N' && bytes[3] == 'G'
                && bytes[4] == 0x0D && bytes[5] == 0x0A && bytes[6] == 0x1A && bytes[7] == 0x0A) {
            return "image/png";
        }
        return null;
    }

    private static ApiProblemException problem(HttpStatus status, String code, String detail) {
        return new ApiProblemException(status, code.toLowerCase().replace('_', '-'), detail, code, detail);
    }
}
