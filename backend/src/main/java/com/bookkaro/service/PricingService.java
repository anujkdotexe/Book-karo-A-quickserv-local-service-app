package com.bookkaro.service;

import com.bookkaro.model.SystemSettings;
import com.bookkaro.repository.SystemSettingsRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;

/**
 * Platform pricing rules. The service fee is charged once per booking.
 */
@Service
@RequiredArgsConstructor
public class PricingService {

    private static final String SERVICE_FEE_KEY = "pricing.service_fee";
    // Same fallback the frontend shows when the setting is missing
    private static final BigDecimal DEFAULT_SERVICE_FEE = BigDecimal.valueOf(99);

    private final SystemSettingsRepository settingsRepository;

    public BigDecimal serviceFee() {
        return settingsRepository.findBySettingKey(SERVICE_FEE_KEY)
                .map(SystemSettings::getSettingValue)
                .map(PricingService::parseFee)
                .orElse(DEFAULT_SERVICE_FEE);
    }

    private static BigDecimal parseFee(String value) {
        try {
            // Whole rupees, matching parseInt in the frontend
            BigDecimal fee = new BigDecimal(value.trim()).setScale(0, RoundingMode.DOWN);
            return fee.signum() < 0 ? DEFAULT_SERVICE_FEE : fee;
        } catch (NumberFormatException e) {
            return DEFAULT_SERVICE_FEE;
        }
    }
}
