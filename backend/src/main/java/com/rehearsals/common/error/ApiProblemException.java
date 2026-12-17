package com.rehearsals.common.error;

import java.util.Collections;
import java.util.Map;
import org.springframework.http.HttpStatus;

public class ApiProblemException extends RuntimeException {

    private final HttpStatus status;
    private final String typeSlug;
    private final String title;
    private final String code;
    private final Map<String, Object> properties;

    public ApiProblemException(HttpStatus status, String typeSlug, String title, String code, String detail) {
        this(status, typeSlug, title, code, detail, Collections.emptyMap());
    }

    public ApiProblemException(
            HttpStatus status,
            String typeSlug,
            String title,
            String code,
            String detail,
            Map<String, Object> properties) {
        super(detail);
        this.status = status;
        this.typeSlug = typeSlug;
        this.title = title;
        this.code = code;
        this.properties = properties == null ? Collections.emptyMap() : Map.copyOf(properties);
    }

    public HttpStatus getStatus() {
        return status;
    }

    public String getTypeSlug() {
        return typeSlug;
    }

    public String getTitle() {
        return title;
    }

    public String getCode() {
        return code;
    }

    public Map<String, Object> getProperties() {
        return properties;
    }
}
