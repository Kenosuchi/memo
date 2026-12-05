package com.memo.status;

import java.util.Map;

import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
class StatusController {

    @GetMapping(path = "/api/status", produces = MediaType.APPLICATION_JSON_VALUE)
    Map<String, String> status() {
        return Map.of("status", "ready");
    }
}
