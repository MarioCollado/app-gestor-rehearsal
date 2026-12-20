package com.rehearsals.users.api;

import com.rehearsals.auth.security.AuthenticatedUser;
import com.rehearsals.users.domain.UserAvatar;
import com.rehearsals.users.service.AvatarService;
import com.rehearsals.users.service.UserService;
import java.time.Duration;
import java.util.UUID;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/v1/users")
public class UserAvatarController {

    private final AvatarService avatarService;
    private final UserService userService;

    public UserAvatarController(AvatarService avatarService, UserService userService) {
        this.avatarService = avatarService;
        this.userService = userService;
    }

    @PutMapping(value = "/me/avatar", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public UserProfileResponse upload(
            @AuthenticationPrincipal AuthenticatedUser user,
            @RequestParam("file") MultipartFile file) {
        avatarService.upload(user.userId(), file);
        return userService.getMe(user.userId());
    }

    @GetMapping("/{userId}/avatar")
    public ResponseEntity<byte[]> avatar(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID userId) {
        UserAvatar avatar = avatarService.find(user.userId(), userId);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(avatar.getContentType()))
                .cacheControl(CacheControl.maxAge(Duration.ofHours(1)).cachePrivate())
                .body(avatar.getData());
    }
}
