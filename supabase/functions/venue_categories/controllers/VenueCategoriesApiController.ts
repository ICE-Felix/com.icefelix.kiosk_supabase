import { ResponseService } from "../../_shared/services/ResponseService.ts";
import { ResponseType } from "../../_shared/services/ErrorsService.ts";
import { Controller } from "../../_shared/controllers/Controller.ts";
import { AuthenticationService } from "../../_shared/services/AuthenticationService.ts";

// Define resource data interface
interface VenueCategoriesData {
  name: string;
  [key: string]: unknown;
}

export class VenueCategoriesApiController extends Controller<VenueCategoriesData> {
  
   // Validation method
  private validateVenueCategoriesData(data: VenueCategoriesData,): { isValid: boolean; errors: string[] } {
  const errors: string[] = [];

  // Validate required fields
  if (
      !data.name || typeof data.name !== "string" ||
      data.name.trim() === ""
  ) {
      errors.push("name is required and must be a non-empty string");
  }

  return {
      isValid: errors.length === 0,
      errors,
    };
  }

  // Validation method for updates (only validates present fields)
  private validateVenueCategoriesDataForUpdate(
    data: Partial<VenueCategoriesData>,
  ): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    // Validate name if present
    if (data.name !== undefined) {
      if (
        !data.name || typeof data.name !== "string" ||
        data.name.trim() === ""
      ) {
        errors.push("name must be a non-empty string");
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  // Core API methods
  override async get(id?: string, _req?: Request): Promise<Response> {
    this.logAction("VenueCategoriesAPI GET", { id });

    const { client } = await AuthenticationService.authenticate(_req!);

    this.logAction(typeof client);

    if (id) {
      console.log(`API: Fetching venue category with id: ${id}`);
      return client
        .from("venue_categories")
        .select("*")
        .eq("id", id)
        .is("deleted_at", null)
        .single()
        .then(({ data, error }) => {
          if (error) {
            return ResponseService.error(
              "Error fetching venue category",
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

    console.log("API: Fetching all venue categories");
    return client
      .from("venue_categories")
      .select("*")
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (error) {
          return ResponseService.error(
            "Error fetching venue categories",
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
    data: VenueCategoriesData,
    _req?: Request,
  ): Promise<Response> {
    this.logAction("VenueCategoriesAPI POST", { data });

    // Validate news category data
    const validation = this.validateVenueCategoriesData(data);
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
    const venueCategoryData = {
      name: data.name.trim(),
    };

    console.log("API: Creating new venue category", venueCategoryData);

    return client
      .from("venue_categories")
      .insert(venueCategoryData)
      .select()
      .single()
      .then(({ data, error }) => {
        if (error) {
          return ResponseService.error(
            "Error creating venue category",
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
    data: Partial<VenueCategoriesData>,
    _req?: Request,
  ): Promise<Response> {
    this.logAction("VenueCategoriesAPI PUT", { id, data });

    // Validate venue category data (only validates present fields)
    const validation = this.validateVenueCategoriesDataForUpdate(data);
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
    const venueCategoryData: Record<string, any> = {
      updated_at: new Date().toISOString(),
    };

    // Only add name field if it was provided in the request
    if (data.name !== undefined) {
      venueCategoryData.name = data.name.trim();
    }

    console.log(`API: Updating venue category with id: ${id}`, venueCategoryData);

    return client
      .from("venue_categories")
      .update(venueCategoryData)
      .eq("id", id)
      .is("deleted_at", null)
      .select()
      .single()
      .then(({ data, error }) => {
        if (error) {
          return ResponseService.error(
            "Error updating venue category",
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
    this.logAction("VenueCategoriesAPI DELETE", { id });

    const { client } = await AuthenticationService.authenticate(_req!);

    console.log(`API: Soft deleting venue category with id: ${id}`);

    return client
      .from("venue_categories")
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
            "Error deleting venue category",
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