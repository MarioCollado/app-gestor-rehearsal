package com.rehearsals.users.service;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class AvatarServiceTest {

    @Test
    void detectsJpegFromHeaderBytes() {
        byte[] jpeg = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0, 0, 0x10};
        assertThat(AvatarService.detectType(jpeg)).isEqualTo("image/jpeg");
    }

    @Test
    void detectsPngFromSignature() {
        byte[] png = {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A, 0};
        assertThat(AvatarService.detectType(png)).isEqualTo("image/png");
    }

    @Test
    void rejectsOtherContentEvenWhenItLooksLikeAnImageName() {
        byte[] html = "<html>not an image</html>".getBytes();
        byte[] gif = "GIF89a".getBytes();
        assertThat(AvatarService.detectType(html)).isNull();
        assertThat(AvatarService.detectType(gif)).isNull();
        assertThat(AvatarService.detectType(new byte[0])).isNull();
    }
}
