import { ResponseService } from "../../_shared/services/ResponseService.ts";
import { ResponseType } from "../../_shared/services/ErrorsService.ts";
import { Controller } from "../../_shared/controllers/Controller.ts";
import { AuthenticationService } from "../../_shared/services/AuthenticationService.ts";

// Define resource data interface
interface VenueGeneralAttributesData {
  type: string;
  value: string;
  [key: string]: unknown;
}

export class VenueGeneralAttributesApiController extends Controller<VenueGeneralAttributesData> {
  
  // Validation method
  private validateVenueGeneralAttributesData(data: VenueGeneralAttributesData,): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    // Validate required fields
    if (
      !data.type || typeof data.type !== "string" ||
      data.type.trim() === ""
    ) {
      errors.push("type is required and must be a non-empty string");
    }

    if (
      !data.value || typeof data.value !== "string" ||
      data.value.trim() === ""
    ) {
      errors.push("value is required and must be a non-empty string");
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  // Validation method for partial updates
  private validateVenueGeneralAttributesDataForUpdate(data: Partial<VenueGeneralAttributesData>): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (data.type !== undefined) {
      if (!data.type || typeof data.type !== "string" || data.type.trim() === "") {
        errors.push("type must be a non-empty string if provided");
      }
    }

    if (data.value !== undefined) {
      if (!data.value || typeof data.value !== "string" || data.value.trim() === "") {
        errors.push("value must be a non-empty string if provided");
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  // Validation method for country data
  private validateCountriesData(data: { name?: unknown; code?: unknown }): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!data.name || typeof data.name !== "string" || data.name.trim() === "") {
      errors.push("name is required and must be a non-empty string");
    }

    if (!data.code || typeof data.code !== "string" || data.code.trim() === "") {
      errors.push("code is required and must be a non-empty string");
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  // Core API methods
  override async get(id?: string, _req?: Request): Promise<Response> {
    this.logAction("VenueGeneralAttributesAPI GET", { id });

    const { client } = await AuthenticationService.authenticate(_req!);

    this.logAction(typeof client);

    if (id) {
      console.log(`API: Fetching venue general attribute with id: ${id}`);
      return client
        .from("venue_general_attributes")
        .select("*")
        .eq("id", id)
        .is("deleted_at", null)
        .single()
        .then(({ data, error }) => {
          if (error) {
            return ResponseService.error(
              "Error fetching venue general attribute",
              error.code,
              400,
              error,
              ResponseType.API,
            );
          }
          return ResponseService.success(
            data,
            200,
            undefined,
            ResponseType.API,
          );
        });
    }

    console.log("API: Fetching all venue general attributes");
    return client
      .from("venue_general_attributes")
      .select("*")
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (error) {
          return ResponseService.error(
            "Error fetching venue general attributes",
            error.code,
            400,
            error,
            ResponseType.API,
          );
        }
        return ResponseService.success(
          data,
          200,
          undefined,
          ResponseType.API,
        );
      });
  }

  override async post(
    data: VenueGeneralAttributesData,
    _req?: Request,
  ): Promise<Response> {
    this.logAction("VenueGeneralAttributesAPI POST", { data });

    // Validate news category data
    const validation = this.validateVenueGeneralAttributesData(data);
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

    // Prepare data for insertion (trim strings)
    const venueGeneralAttributesData = {
      type: data.type.trim(),
      value: data.value.trim(),
    };

    console.log("API: Creating new venue general attribute", venueGeneralAttributesData);

    return client
      .from("venue_general_attributes")
      .insert(venueGeneralAttributesData)
      .select()
      .single()
      .then(({ data, error }) => {
        if (error) {
          return ResponseService.error(
            "Error creating venue general attribute",
            error.code,
            400,
            error,
            ResponseType.API,
          );
        }
        return ResponseService.created(
          data,
          data.id,
          ResponseType.API,
        );
      });
  }

  override async put(
    id: string,
    data: Partial<VenueGeneralAttributesData>,
    _req?: Request,
  ): Promise<Response> {
    this.logAction("VenueGeneralAttributesAPI PUT", { id, data });

    // Validate venue general attribute data (only validates present fields)
    const validation = this.validateVenueGeneralAttributesDataForUpdate(data);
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
    const venueGeneralAttributesData: Record<string, any> = {
      updated_at: new Date().toISOString(),
    };

    // Only add name field if it was provided in the request
    if (data.type !== undefined) {
      venueGeneralAttributesData.type = data.type.trim();
    }

    if (data.value !== undefined) {
      venueGeneralAttributesData.value = data.value.trim();
    }

    console.log(`API: Updating venue general attribute with id: ${id}`, venueGeneralAttributesData);

    return client
      .from("venue_general_attributes")
      .update(venueGeneralAttributesData)
      .eq("id", id)
      .is("deleted_at", null)
      .select()
      .single()
      .then(({ data, error }) => {
        if (error) {
          return ResponseService.error(
            "Error updating venue general attribute",
            error.code,
            400,
            error,
            ResponseType.API,
          );
        }
        return ResponseService.success(
          data,
          200,
          undefined,
          ResponseType.API,
        );
      });
  }

  override async delete(id: string, _req?: Request): Promise<Response> {
    this.logAction("VenueGeneralAttributesAPI DELETE", { id });

    const { client } = await AuthenticationService.authenticate(_req!);

    console.log(`API: Soft deleting venue general attribute with id: ${id}`);

    return client
      .from("venue_general_attributes")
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
            "Error deleting venue general attribute",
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