package com.rehearsals.friends.api;

import com.rehearsals.auth.security.AuthenticatedUser;
import com.rehearsals.friends.service.FriendService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import java.util.UUID;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.http.HttpStatus;

@RestController
@RequestMapping("/api/v1/friends")
@Tag(name = "Friends", description = "Lista de amigos del usuario autenticado")
public class FriendController {

    private final FriendService friendService;

    public FriendController(FriendService friendService) {
        this.friendService = friendService;
    }

    @GetMapping
    @Operation(summary = "Listar mis amigos")
    public List<FriendResponse> list(@AuthenticationPrincipal AuthenticatedUser user) {
        return friendService.list(user.userId());
    }

    @PutMapping("/{friendId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Añadir un amigo (idempotente)")
    public void add(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID friendId) {
        friendService.add(user.userId(), friendId);
    }

    @DeleteMapping("/{friendId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Quitar un amigo")
    public void remove(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID friendId) {
        friendService.remove(user.userId(), friendId);
    }
}
