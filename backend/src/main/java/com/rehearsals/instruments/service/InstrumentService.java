package com.rehearsals.instruments.service;

import com.rehearsals.bands.domain.BandMember;
import com.rehearsals.bands.domain.MembershipStatus;
import com.rehearsals.bands.repository.BandMemberRepository;
import com.rehearsals.bands.service.BandAccess;
import com.rehearsals.common.error.ApiProblemException;
import com.rehearsals.instruments.domain.Instrument;
import com.rehearsals.users.api.UserProfileResponse;
import com.rehearsals.users.service.UserService;
import java.time.Instant;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class InstrumentService {

    private final UserService userService;
    private final BandAccess bandAccess;
    private final BandMemberRepository bandMemberRepository;

    public InstrumentService(
            UserService userService,
            BandAccess bandAccess,
            BandMemberRepository bandMemberRepository) {
        this.userService = userService;
        this.bandAccess = bandAccess;
        this.bandMemberRepository = bandMemberRepository;
    }

    /** Sustituye los instrumentos del perfil. Quita de todos los grupos activos los que ya no toca. */
    @Transactional
    public UserProfileResponse updateMine(UUID userId, List<Instrument> requested) {
        Set<Instrument> instruments = toSet(requested);
        UserProfileResponse profile = userService.replaceInstruments(userId, instruments);
        for (BandMember membership : bandMemberRepository.findByUserIdAndStatus(userId, MembershipStatus.ACTIVE)) {
            membership.retainInstruments(instruments);
        }
        return profile;
    }

    /** Instrumentos que toco en un grupo concreto. Deben estar antes en mi perfil. */
    @Transactional
    public void replaceForBand(UUID bandId, UUID userId, List<Instrument> requested) {
        BandMember membership = bandAccess.requireActiveMember(bandId, userId);
        Set<Instrument> instruments = toSet(requested);
        Set<Instrument> profile = userService.instrumentsOf(userId);
        if (!profile.containsAll(instruments)) {
            throw new ApiProblemException(
                    HttpStatus.BAD_REQUEST,
                    "instrument-not-in-profile",
                    "Instrument not in profile",
                    "INSTRUMENT_NOT_IN_PROFILE",
                    "Solo puedes elegir instrumentos que tengas en tu perfil.");
        }
        membership.replaceInstruments(instruments, Instant.now());
    }

    private static Set<Instrument> toSet(List<Instrument> requested) {
        Set<Instrument> instruments = EnumSet.noneOf(Instrument.class);
        if (requested != null) {
            instruments.addAll(requested);
        }
        return instruments;
    }
}
