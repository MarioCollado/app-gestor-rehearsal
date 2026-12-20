package com.rehearsals.users.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "users")
public class User {

    @Id
    private UUID id;

    @Column(nullable = false, unique = true, length = 254)
    private String email;

    @Column(name = "password_hash", nullable = false)
    private String passwordHash;

    @Column(name = "display_name", nullable = false, length = 60)
    private String displayName;

    @Column(nullable = false, length = 64)
    private String timezone;

    @Column(name = "birth_date")
    private LocalDate birthDate;

    @Enumerated(EnumType.STRING)
    @Column(length = 10)
    private Gender gender;

    @Column(name = "avatar_updated_at")
    private Instant avatarUpdatedAt;

    @Column(name = "deleted_at")
    private Instant deletedAt;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected User() {
    }

    public User(UUID id, String email, String passwordHash, String displayName, String timezone, Instant now) {
        this.id = id;
        this.email = email;
        this.passwordHash = passwordHash;
        this.displayName = displayName;
        this.timezone = timezone;
        this.createdAt = now;
        this.updatedAt = now;
    }

    public UUID getId() {
        return id;
    }

    public String getEmail() {
        return email;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public String getDisplayName() {
        return displayName;
    }

    public String getTimezone() {
        return timezone;
    }

    public LocalDate getBirthDate() {
        return birthDate;
    }

    public Gender getGender() {
        return gender;
    }

    public Instant getAvatarUpdatedAt() {
        return avatarUpdatedAt;
    }

    public Instant getDeletedAt() {
        return deletedAt;
    }

    public void updateProfile(String displayName, String timezone, Instant now) {
        if (displayName != null) {
            this.displayName = displayName;
        }
        if (timezone != null) {
            this.timezone = timezone;
        }
        this.updatedAt = now;
    }

    /** Campos opcionales: change* indica si el cliente los envió. Un valor null con change=true los borra. */
    public void updateDetails(boolean changeBirthDate, LocalDate birthDate, boolean changeGender, Gender gender, Instant now) {
        if (changeBirthDate) {
            this.birthDate = birthDate;
        }
        if (changeGender) {
            this.gender = gender;
        }
        this.updatedAt = now;
    }

    public void markAvatarUpdated(Instant now) {
        this.avatarUpdatedAt = now;
        this.updatedAt = now;
    }
}
