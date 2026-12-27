package com.bookkaro.config;

import org.springframework.beans.factory.config.BeanFactoryPostProcessor;
import org.springframework.beans.factory.config.ConfigurableListableBeanFactory;
import org.springframework.context.EnvironmentAware;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;

/**
 * Stops startup when a required secret is missing. A BeanFactoryPostProcessor runs before
 * any bean is created, so lazy initialization and the database connection cannot get in first.
 */
@Component
public class RequiredSecretsCheck implements BeanFactoryPostProcessor, EnvironmentAware {

    private Environment environment;

    @Override
    public void setEnvironment(Environment environment) {
        this.environment = environment;
    }

    @Override
    public void postProcessBeanFactory(ConfigurableListableBeanFactory beanFactory) {
        require("spring.datasource.password", "SPRING_DATASOURCE_PASSWORD (or PGPASSWORD)");
        String jwtSecret = require("jwt.secret", "JWT_SECRET");
        if (jwtSecret.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalStateException("JWT_SECRET must be at least 32 characters long");
        }
    }

    private String require(String property, String variable) {
        String value;
        try {
            value = environment.getProperty(property);
        } catch (IllegalArgumentException unresolved) {
            value = null;
        }
        if (value == null || value.isBlank() || value.startsWith("${")) {
            throw new IllegalStateException("Required environment variable is not set: " + variable);
        }
        return value;
    }
}
