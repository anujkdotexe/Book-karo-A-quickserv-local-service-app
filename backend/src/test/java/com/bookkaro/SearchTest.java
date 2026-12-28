package com.bookkaro;

import com.bookkaro.model.Vendor;
import org.junit.jupiter.api.Test;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.http.HttpMethod.GET;

/** The plain matching used when pg_trgm is not there; typo tolerance needs PostgreSQL */
class SearchTest extends IntegrationTest {

    @Test
    void everyWordMustMatchAndUnapprovedServicesStayHidden() throws Exception {
        Vendor vendor = vendor();
        String marker = "zz" + UUID.randomUUID().toString().substring(0, 8);
        var shown = service(vendor, 500);
        shown.setServiceName(marker + " Tap Repair");
        services.save(shown);
        var hidden = service(vendor, 500);
        hidden.setServiceName(marker + " Secret Repair");
        hidden.setApprovalStatus(com.bookkaro.model.Service.ApprovalStatus.PENDING);
        services.save(hidden);

        var found = call(GET, "/services/autocomplete?q=" + marker + "%20repair", null, null);
        assertThat(found.data()).hasSize(1);
        assertThat(found.data().get(0).get("name").asText()).isEqualTo(marker + " Tap Repair");
        assertThat(call(GET, "/services/autocomplete?q=" + marker + "%20painting", null, null).data()).isEmpty();
        assertThat(call(GET, "/services/search?keyword=repair%20for%20" + marker, null, null).data()).hasSize(1);
    }
}
