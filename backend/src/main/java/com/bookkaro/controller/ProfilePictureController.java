package com.bookkaro.controller;

import com.bookkaro.exception.ResourceNotFoundException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Serves uploaded profile pictures. Public, so an img tag can load them.
 */
@RestController
public class ProfilePictureController {

    // Only names the upload endpoint generates, so a request cannot reach any other file
    private static final Pattern FILE_NAME =
            Pattern.compile("profile_\\d+_[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\\.(jpg|png|gif|webp)");

    private final Path directory;

    public ProfilePictureController(@Value("${app.upload.dir:uploads}") String uploadDir) {
        this.directory = Path.of(uploadDir, "profile-pictures");
    }

    Path directory() {
        return directory;
    }

    @GetMapping("/uploads/profile-pictures/{filename:.+}")
    public ResponseEntity<Resource> get(@PathVariable String filename) {
        Matcher name = FILE_NAME.matcher(filename);
        if (!name.matches() || !Files.isRegularFile(directory.resolve(filename))) {
            throw new ResourceNotFoundException("File not found");
        }
        MediaType type = switch (name.group(1)) {
            case "jpg" -> MediaType.IMAGE_JPEG;
            case "png" -> MediaType.IMAGE_PNG;
            case "gif" -> MediaType.IMAGE_GIF;
            default -> MediaType.parseMediaType("image/webp");
        };
        // A new upload gets a new name, so the content of a URL never changes
        return ResponseEntity.ok()
                .contentType(type)
                .cacheControl(CacheControl.maxAge(Duration.ofDays(30)).cachePublic())
                .body(new FileSystemResource(directory.resolve(filename)));
    }
}
