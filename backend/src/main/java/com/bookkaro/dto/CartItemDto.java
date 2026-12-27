package com.bookkaro.dto;

import lombok.Data;

@Data
public class CartItemDto {
    private Long id;
    private Long serviceId;
    private String serviceName;
    private String name; // Alias for serviceName to support frontend
    private String description;
    private String category;
    private String city;
    private String state;
    private java.math.BigDecimal price;
    private Integer quantity;
    private java.math.BigDecimal subtotal;
    private VendorInfoDto vendor;
}
