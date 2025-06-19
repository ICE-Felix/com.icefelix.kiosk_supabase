import { ResponseService } from "../../_shared/services/ResponseService.ts";
import { ResponseType } from "../../_shared/services/ErrorsService.ts";
import { Controller } from "../../_shared/controllers/Controller.ts";
import { AuthenticationService } from "../../_shared/services/AuthenticationService.ts";

// Define partners data interface matching the database table
interface PartnersData {
  company_name: string;
  tax_id: string;
  registration_number?: string;
  address?: string;
  bank_account?: string;
  bank_name?: string;
  administrator_contact_id?: string;
  is_active?: boolean;
  business_email?: string;
  orders_email?: string;
  [key: string]: unknown;
}

// Define interface for contact data
interface ContactData {
  id: string;
  first_name: string;
  last_name: string;
  phone_no?: string;
  email?: string;
}

// Define extended interface for partner data with contact information
interface PartnersDataWithContact extends PartnersData {
  administrator_contact?: ContactData;
  administrator_name?: string;
}

export class PartnersApiController extends Controller<PartnersData> {
  // Email validation helper
  private isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  // UUID validation helper
  private isValidUUID(uuid: string): boolean {
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    return uuidRegex.test(uuid);
  }

  // Validation method
  private validatePartnersData(
    data: PartnersData,
  ): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    // Validate required fields
    if (
      !data.company_name || typeof data.company_name !== "string" ||
      data.company_name.trim() === ""
    ) {
      errors.push("company_name is required and must be a non-empty string");
    }

    if (
      !data.tax_id || typeof data.tax_id !== "string" ||
      data.tax_id.trim() === ""
    ) {
      errors.push("tax_id is required and must be a non-empty string");
    }

    // Validate optional fields
    if (
      data.registration_number && typeof data.registration_number === "string" &&
      data.registration_number.trim() === ""
    ) {
      errors.push("registration_number must be a non-empty string if provided");
    }

    if (
      data.address && typeof data.address === "string" &&
      data.address.trim() === ""
    ) {
      errors.push("address must be a non-empty string if provided");
    }

    if (
      data.bank_account && typeof data.bank_account === "string" &&
      data.bank_account.trim() === ""
    ) {
      errors.push("bank_account must be a non-empty string if provided");
    }

    if (
      data.bank_name && typeof data.bank_name === "string" &&
      data.bank_name.trim() === ""
    ) {
      errors.push("bank_name must be a non-empty string if provided");
    }

    // Validate administrator_contact_id if provided
    if (
      data.administrator_contact_id && typeof data.administrator_contact_id === "string"
    ) {
      if (!this.isValidUUID(data.administrator_contact_id)) {
        errors.push("administrator_contact_id must be a valid UUID");
      }
    }

    // Validate is_active if provided - accept boolean or string "1"/"0"
    if (data.is_active !== undefined) {
      if (typeof data.is_active !== "boolean" && 
          typeof data.is_active !== "string" && 
          typeof data.is_active !== "number") {
        errors.push("is_active must be a boolean, string ('1'/'0'), or number (1/0)");
      } else if (typeof data.is_active === "string" && 
                 data.is_active !== "1" && 
                 data.is_active !== "0") {
        errors.push("is_active string value must be '1' or '0'");
      } else if (typeof data.is_active === "number" && 
                 data.is_active !== 1 && 
                 data.is_active !== 0) {
        errors.push("is_active number value must be 1 or 0");
      }
    }

    // Validate business_email format if provided
    if (
      data.business_email && typeof data.business_email === "string" && 
      data.business_email.trim() !== ""
    ) {
      if (!this.isValidEmail(data.business_email.trim())) {
        errors.push("business_email must be a valid email address");
      }
    }

    // Validate orders_email format if provided
    if (
      data.orders_email && typeof data.orders_email === "string" && 
      data.orders_email.trim() !== ""
    ) {
      if (!this.isValidEmail(data.orders_email.trim())) {
        errors.push("orders_email must be a valid email address");
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  // Validation method for updates (only validates present fields)
  private validatePartnersDataForUpdate(
    data: Partial<PartnersData>,
  ): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    // Validate company_name if present
    if (data.company_name !== undefined) {
      if (
        !data.company_name || typeof data.company_name !== "string" ||
        data.company_name.trim() === ""
      ) {
        errors.push("company_name must be a non-empty string");
      }
    }

    // Validate tax_id if present
    if (data.tax_id !== undefined) {
      if (
        !data.tax_id || typeof data.tax_id !== "string" ||
        data.tax_id.trim() === ""
      ) {
        errors.push("tax_id must be a non-empty string");
      }
    }

    // Validate optional fields if present
    if (data.registration_number !== undefined && data.registration_number !== null) {
      if (typeof data.registration_number === "string" && data.registration_number.trim() === "") {
        errors.push("registration_number must be a non-empty string if provided");
      }
    }

    if (data.address !== undefined && data.address !== null) {
      if (typeof data.address === "string" && data.address.trim() === "") {
        errors.push("address must be a non-empty string if provided");
      }
    }

    if (data.bank_account !== undefined && data.bank_account !== null) {
      if (typeof data.bank_account === "string" && data.bank_account.trim() === "") {
        errors.push("bank_account must be a non-empty string if provided");
      }
    }

    if (data.bank_name !== undefined && data.bank_name !== null) {
      if (typeof data.bank_name === "string" && data.bank_name.trim() === "") {
        errors.push("bank_name must be a non-empty string if provided");
      }
    }

    // Validate administrator_contact_id if present
    if (data.administrator_contact_id !== undefined && data.administrator_contact_id !== null) {
      if (typeof data.administrator_contact_id === "string" && !this.isValidUUID(data.administrator_contact_id)) {
        errors.push("administrator_contact_id must be a valid UUID");
      }
    }

    // Validate is_active if present - accept boolean or string "1"/"0"
    if (data.is_active !== undefined) {
      if (typeof data.is_active !== "boolean" && 
          typeof data.is_active !== "string" && 
          typeof data.is_active !== "number") {
        errors.push("is_active must be a boolean, string ('1'/'0'), or number (1/0)");
      } else if (typeof data.is_active === "string" && 
                 data.is_active !== "1" && 
                 data.is_active !== "0") {
        errors.push("is_active string value must be '1' or '0'");
      } else if (typeof data.is_active === "number" && 
                 data.is_active !== 1 && 
                 data.is_active !== 0) {
        errors.push("is_active number value must be 1 or 0");
      }
    }

    // Validate business_email format if present
    if (data.business_email !== undefined && data.business_email !== null) {
      if (typeof data.business_email === "string" && data.business_email.trim() !== "") {
        if (!this.isValidEmail(data.business_email.trim())) {
          errors.push("business_email must be a valid email address");
        }
      }
    }

    // Validate orders_email format if present
    if (data.orders_email !== undefined && data.orders_email !== null) {
      if (typeof data.orders_email === "string" && data.orders_email.trim() !== "") {
        if (!this.isValidEmail(data.orders_email.trim())) {
          errors.push("orders_email must be a valid email address");
        }
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  // Helper method to add administrator_name to partner data
  private addAdministratorName(partner: any): any {
    if (partner.administrator_contact && partner.administrator_contact.first_name && partner.administrator_contact.last_name) {
      partner.administrator_name = `${partner.administrator_contact.first_name} ${partner.administrator_contact.last_name}`;
    }
    return partner;
  }

  // Helper method to convert is_active to boolean
  private convertIsActiveToBoolean(value: any): boolean {
    if (typeof value === "boolean") {
      return value;
    }
    if (typeof value === "string") {
      return value === "1";
    }
    if (typeof value === "number") {
      return value === 1;
    }
    return false; // fallback
  }

  // Core API methods
  override async get(id?: string, _req?: Request): Promise<Response> {
    this.logAction("PartnersAPI GET", { id });

    const { client } = await AuthenticationService.authenticate(_req!);

    this.logAction(typeof client);

    if (id) {
      console.log(`API: Fetching partner with id: ${id}`);
      return client
        .from("partners")
        .select(`
          *,
          administrator_contact:administrator_contact_id(
            id,
            first_name,
            last_name,
            phone_no,
            email
          )
        `)
        .eq("id", id)
        .is("deleted_at", null)
        .single()
        .then(({ data, error }) => {
          if (error) {
            return ResponseService.error(
              "Error fetching partner",
              error.code,
              400,
              error,
              ResponseType.API,
            );
          }
          
          // Add administrator_name if contact exists
          const partnerWithName = this.addAdministratorName(data);
          
          return ResponseService.success(
            partnerWithName,
            200,
            undefined,
            ResponseType.API,
          );
        });
    }

    console.log("API: Fetching all partners");
    return client
      .from("partners")
      .select(`
        *,
        administrator_contact:administrator_contact_id(
          id,
          first_name,
          last_name,
          phone_no,
          email
        )
      `)
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (error) {
          return ResponseService.error(
            "Error fetching partners",
            error.code,
            400,
            error,
            ResponseType.API,
          );
        }
        
        // Add administrator_name to each partner if contact exists
        const partnersWithNames = data?.map((partner: any) => 
          this.addAdministratorName(partner)
        );
        
        return ResponseService.success(
          partnersWithNames,
          200,
          undefined,
          ResponseType.API,
        );
      });
  }

  override async post(data: PartnersData, _req?: Request): Promise<Response> {
    this.logAction("PartnersAPI POST", { data });

    // Validate partner data
    const validation = this.validatePartnersData(data);
    if (!validation.isValid) {
      return Promise.resolve(ResponseService.error(
        "Validation failed",
        "VALIDATION_ERROR",
        400,
        { errors: validation.errors },
        ResponseType.API,
      ));
    }

    const { client } = await AuthenticationService.authenticate(_req!);

    // Prepare data for insertion (trim strings and handle nulls)
    const partnerData = {
      company_name: data.company_name.trim(),
      tax_id: data.tax_id.trim(),
      registration_number: data.registration_number?.trim() || null,
      address: data.address?.trim() || null,
      bank_account: data.bank_account?.trim() || null,
      bank_name: data.bank_name?.trim() || null,
      administrator_contact_id: data.administrator_contact_id || null,
      is_active: data.is_active !== undefined ? this.convertIsActiveToBoolean(data.is_active) : true,
      business_email: data.business_email?.trim() || null,
      orders_email: data.orders_email?.trim() || null,
    };

    console.log("API: Creating new partner", partnerData);

    return client
      .from("partners")
      .insert(partnerData)
      .select(`
        *,
        administrator_contact:administrator_contact_id(
          id,
          first_name,
          last_name,
          phone_no,
          email
        )
      `)
      .single()
      .then(({ data, error }) => {
        if (error) {
          return ResponseService.error(
            "Error creating partner",
            error.code,
            400,
            error,
            ResponseType.API,
          );
        }
        
        // Add administrator_name if contact exists
        const partnerWithName = this.addAdministratorName(data);
        
        return ResponseService.created(
          partnerWithName,
          data.id,
          ResponseType.API,
        );
      });
  }

  override async put(
    id: string,
    data: Partial<PartnersData>,
    _req?: Request,
  ): Promise<Response> {
    this.logAction("PartnersAPI PUT", { id, data });

    // Validate partner data (only validates present fields)
    const validation = this.validatePartnersDataForUpdate(data);
    if (!validation.isValid) {
      return Promise.resolve(ResponseService.error(
        "Validation failed",
        "VALIDATION_ERROR",
        400,
        { errors: validation.errors },
        ResponseType.API,
      ));
    }

    const { client } = await AuthenticationService.authenticate(_req!);

    // Prepare data for update (only include fields that were sent)
    const partnerData: Record<string, any> = {
      updated_at: new Date().toISOString(),
    };

    // Only add fields that were provided in the request
    if (data.company_name !== undefined) {
      partnerData.company_name = data.company_name.trim();
    }

    if (data.tax_id !== undefined) {
      partnerData.tax_id = data.tax_id.trim();
    }

    if (data.registration_number !== undefined) {
      partnerData.registration_number = data.registration_number?.trim() || null;
    }

    if (data.address !== undefined) {
      partnerData.address = data.address?.trim() || null;
    }

    if (data.bank_account !== undefined) {
      partnerData.bank_account = data.bank_account?.trim() || null;
    }

    if (data.bank_name !== undefined) {
      partnerData.bank_name = data.bank_name?.trim() || null;
    }

    if (data.administrator_contact_id !== undefined) {
      partnerData.administrator_contact_id = data.administrator_contact_id || null;
    }

    if (data.is_active !== undefined) {
      partnerData.is_active = this.convertIsActiveToBoolean(data.is_active);
    }

    if (data.business_email !== undefined) {
      partnerData.business_email = data.business_email?.trim() || null;
    }

    if (data.orders_email !== undefined) {
      partnerData.orders_email = data.orders_email?.trim() || null;
    }

    console.log(`API: Updating partner with id: ${id}`, partnerData);

    return client
      .from("partners")
      .update(partnerData)
      .eq("id", id)
      .is("deleted_at", null)
      .select(`
        *,
        administrator_contact:administrator_contact_id(
          id,
          first_name,
          last_name,
          phone_no,
          email
        )
      `)
      .single()
      .then(({ data, error }) => {
        if (error) {
          return ResponseService.error(
            "Error updating partner",
            error.code,
            400,
            error,
            ResponseType.API,
          );
        }
        
        // Add administrator_name if contact exists
        const partnerWithName = this.addAdministratorName(data);
        
        return ResponseService.success(
          partnerWithName,
          200,
          undefined,
          ResponseType.API,
        );
      });
  }

  override async delete(id: string, _req?: Request): Promise<Response> {
    this.logAction("PartnersAPI DELETE", { id });

    const { client } = await AuthenticationService.authenticate(_req!);

    console.log(`API: Soft deleting partner with id: ${id}`);

    return client
      .from("partners")
      .update({
        deleted_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .is("deleted_at", null)
      .select()
      .single()
      .then(({ data, error }) => {
        if (error) {
          return ResponseService.error(
            "Error deleting partner",
            error.code,
            400,
            error,
            ResponseType.API,
          );
        }
        return ResponseService.success(
          { deleted: true, id: data.id },
          200,
          undefined,
          ResponseType.API,
        );
      });
  }
}
