package com.rehearsals.rehearsals.api;

import com.rehearsals.auth.security.AuthenticatedUser;
import com.rehearsals.rehearsals.api.RehearsalDtos.MyRehearsalSummary;
import com.rehearsals.rehearsals.service.MyRehearsalService;
import java.time.LocalDate;
import java.util.List;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/me/rehearsals")
public class MyRehearsalController {

    private final MyRehearsalService myRehearsalService;

    public MyRehearsalController(MyRehearsalService myRehearsalService) {
        this.myRehearsalService = myRehearsalService;
    }

    /** `zone` es la zona horaria del dispositivo: así los días del calendario coinciden con las horas mostradas. */
    @GetMapping
    public List<MyRehearsalSummary> list(
            @AuthenticationPrincipal AuthenticatedUser user,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam String zone) {
        return myRehearsalService.list(user.userId(), from, to, zone);
    }
}
