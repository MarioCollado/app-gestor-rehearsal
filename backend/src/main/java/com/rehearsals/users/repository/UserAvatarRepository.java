package com.rehearsals.users.repository;

import com.rehearsals.users.domain.UserAvatar;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserAvatarRepository extends JpaRepository<UserAvatar, UUID> {
}
