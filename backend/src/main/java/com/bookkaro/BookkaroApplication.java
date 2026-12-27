package com.bookkaro;

import com.bookkaro.service.AppTime;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.data.jpa.repository.config.EnableJpaAuditing;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.annotation.EnableScheduling;

import java.time.ZoneId;
import java.util.TimeZone;

@SpringBootApplication
@EnableJpaAuditing
@EnableScheduling
@EnableAsync
public class BookkaroApplication {

    public static void main(String[] args) {
        // Bookings, "today" and scheduled jobs follow the users' clock, not the server's.
        // hibernate.jdbc.time_zone is the same zone, so stored wall-clock values are not converted.
        TimeZone.setDefault(TimeZone.getTimeZone(ZoneId.of(AppTime.ZONE_ID)));

        SpringApplication app = new SpringApplication(BookkaroApplication.class);
        
        // Startup optimization
        app.setLazyInitialization(true);
        
        app.run(args);
    }
}

