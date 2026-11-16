package api;

import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import exception.ItsmException;

@RestControllerAdvice
public class ApiExceptionHandler {

    @ExceptionHandler(ItsmException.class)
    public ResponseEntity<Map<String, String>> handleItsm(ItsmException e) {
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(Map.of("error", e.getMessage()));
    }
}