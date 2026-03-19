package com.meshdrop;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class MeshDropApplication {
    // Standard Spring Boot main method.
    public static void main(String[] args) {
        SpringApplication.run(MeshDropApplication.class, args);
    }
}
