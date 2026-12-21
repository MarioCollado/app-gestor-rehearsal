package com.rehearsals.friends.api;

import com.rehearsals.auth.security.AuthenticatedUser;
import com.rehearsals.friends.service.FriendService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/friends")
@Tag(name = "Friends", description = "Amigos y solicitudes de amistad del usuario autenticado")
public class FriendController {

    private final FriendService friendService;

    public FriendController(FriendService friendService) {
        this.friendService = friendService;
    }

    @GetMapping
    @Operation(summary = "Listar mis amigos aceptados")
    public List<FriendResponse> friends(@AuthenticationPrincipal AuthenticatedUser user) {
        return friendService.friends(user.userId());
    }

    @GetMapping("/requests")
    @Operation(summary = "Solicitudes pendientes recibidas y enviadas")
    public FriendRequestsResponse requests(@AuthenticationPrincipal AuthenticatedUser user) {
        return friendService.requests(user.userId());
    }

    @PutMapping("/{userId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Enviar solicitud de amistad")
    public void request(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID userId) {
        friendService.request(user.userId(), userId);
    }

    @PostMapping("/{userId}/accept")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Aceptar solicitud recibida")
    public void accept(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID userId) {
        friendService.accept(user.userId(), userId);
    }

    @DeleteMapping("/{userId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Cancelar, rechazar o quitar amistad")
    public void remove(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID userId) {
        friendService.remove(user.userId(), userId);
    }
}
