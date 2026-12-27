package com.bookkaro.service;

import com.bookkaro.dto.AddToCartRequest;
import com.bookkaro.dto.CartItemDto;
import com.bookkaro.dto.VendorInfoDto;
import com.bookkaro.exception.ResourceNotFoundException;
import com.bookkaro.exception.UnauthorizedException;
import com.bookkaro.model.CartItem;
import com.bookkaro.model.Service;
import com.bookkaro.model.User;
import com.bookkaro.repository.CartItemRepository;
import com.bookkaro.repository.ServiceRepository;
import com.bookkaro.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@org.springframework.stereotype.Service
@RequiredArgsConstructor
public class CartService {

    private final CartItemRepository cartItemRepository;
    private final ServiceRepository serviceRepository;
    private final UserRepository userRepository;
    private final BookingService bookingService;

    @Transactional(readOnly = true)
    public List<CartItemDto> getCartItems(String userEmail) {
        User user = requireUser(userEmail);
        return cartItemRepository.findWithDetailsByUserId(user.getId()).stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    /**
     * A cart line is one booking of one service, so adding it again leaves it as is.
     */
    @Transactional
    public CartItemDto addToCart(String userEmail, AddToCartRequest request) {
        User user = requireUser(userEmail);
        Service service = serviceRepository.findById(request.getServiceId())
                .orElseThrow(() -> new ResourceNotFoundException("Service not found"));
        bookingService.requireBookable(service);

        CartItem cartItem = cartItemRepository.findByUserAndService_Id(user, service.getId())
                .orElseGet(() -> CartItem.builder().user(user).service(service).build());
        cartItem.setQuantity(1);

        return mapToDto(cartItemRepository.save(cartItem));
    }

    @Transactional
    public void removeFromCart(String userEmail, Long cartItemId) {
        User user = requireUser(userEmail);
        CartItem cartItem = cartItemRepository.findById(cartItemId)
                .orElseThrow(() -> new ResourceNotFoundException("Cart item not found"));

        if (!cartItem.getUser().getId().equals(user.getId())) {
            throw new UnauthorizedException("Unauthorized access to cart item");
        }

        cartItemRepository.delete(cartItem);
    }

    @Transactional
    public void clearCart(String userEmail) {
        cartItemRepository.deleteByUserId(requireUser(userEmail).getId());
    }

    public long getCartItemCount(String userEmail) {
        return cartItemRepository.countByUserId(requireUser(userEmail).getId());
    }

    private User requireUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
    }

    private CartItemDto mapToDto(CartItem cartItem) {
        CartItemDto dto = new CartItemDto();
        Service service = cartItem.getService();

        dto.setId(cartItem.getId());
        dto.setServiceId(service.getId());
        dto.setServiceName(service.getServiceName());
        dto.setName(service.getServiceName()); // For frontend compatibility
        dto.setDescription(service.getDescription());
        dto.setCategory(service.getCategory() != null ?
            service.getCategory().getName() :
            service.getCategoryLegacy());
        dto.setCity(service.getCity());
        dto.setState(service.getState());
        dto.setPrice(service.getPrice());
        dto.setQuantity(1);
        dto.setSubtotal(service.getPrice());

        if (service.getVendor() != null && service.getVendor().getUser() != null) {
            VendorInfoDto vendorInfo = new VendorInfoDto();
            vendorInfo.setId(service.getVendor().getId());
            vendorInfo.setBusinessName(service.getVendor().getBusinessName());
            vendorInfo.setFirstName(service.getVendor().getUser().getFirstName());
            vendorInfo.setLastName(service.getVendor().getUser().getLastName());
            dto.setVendor(vendorInfo);
        }

        return dto;
    }
}
