package com.bookkaro.service;

import com.bookkaro.dto.VendorOnboardingRequest;
import com.bookkaro.dto.VendorOnboardingStatus;
import com.bookkaro.exception.ConflictException;
import com.bookkaro.exception.ResourceNotFoundException;
import com.bookkaro.model.Category;
import com.bookkaro.model.User;
import com.bookkaro.model.Vendor;
import com.bookkaro.repository.CategoryRepository;
import com.bookkaro.repository.UserRepository;
import com.bookkaro.repository.VendorRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class VendorOnboardingService {

    private final VendorRepository vendorRepository;
    private final UserRepository userRepository;
    private final CategoryRepository categoryRepository;
    private final AuditLogService auditLogService;

    public VendorOnboardingStatus status(Long userId) {
        return vendorRepository.findByUserId(userId)
                .map(VendorOnboardingService::toStatus)
                .orElseGet(() -> new VendorOnboardingStatus("NONE", null));
    }

    /** Create a pending vendor for the user, or send a rejected application in again */
    @Transactional
    public VendorOnboardingStatus apply(Long userId, VendorOnboardingRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        Vendor vendor = vendorRepository.findByUserId(userId).orElse(null);
        if (vendor != null && vendor.getApprovalStatus() != Vendor.ApprovalStatus.REJECTED) {
            throw new ConflictException("You already have a vendor application");
        }
        Category category = categoryRepository.findById(request.categoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Category not found"));

        String action = vendor == null ? "CREATE" : "RESUBMIT";
        if (vendor == null) {
            vendor = Vendor.builder().user(user).build();
        }
        vendor.setBusinessName(request.businessName().trim());
        vendor.setContactPerson(request.contactPerson().trim());
        vendor.setPhone(request.phone().trim());
        vendor.setEmail(user.getEmail());
        vendor.setCity(request.city().trim());
        vendor.setState(request.state().trim());
        vendor.setAddress(request.address().trim());
        vendor.setPostalCode(request.postalCode().trim());
        vendor.setCategory(category);
        vendor.setPrimaryCategory(category.getName());
        vendor.setDescription(request.description());
        vendor.setYearsOfExperience(request.yearsOfExperience());
        vendor.setApprovalStatus(Vendor.ApprovalStatus.PENDING);
        vendor.setRejectionReason(null);
        vendor.setIsActive(true);
        vendor.setIsVerified(false);
        vendor = vendorRepository.save(vendor);

        // No vendor access while the application is pending
        if (user.isVendor()) {
            user.removeRole(User.UserRole.VENDOR);
            user.addRole(User.UserRole.USER);
            userRepository.save(user);
        }

        auditLogService.log("VENDOR", vendor.getId(), action, userId,
                Map.of("businessName", vendor.getBusinessName(), "status", "PENDING"));
        return toStatus(vendor);
    }

    private static VendorOnboardingStatus toStatus(Vendor vendor) {
        String reason = switch (vendor.getApprovalStatus()) {
            case REJECTED -> vendor.getRejectionReason();
            case SUSPENDED -> vendor.getSuspensionReason() != null
                    ? vendor.getSuspensionReason() : vendor.getRejectionReason();
            default -> null;
        };
        return new VendorOnboardingStatus(vendor.getApprovalStatus().name(), reason);
    }
}
