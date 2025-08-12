import { ResponseService } from "../../_shared/services/ResponseService.ts";
import { ResponseType } from "../../_shared/services/ErrorsService.ts";
import { Controller } from "../../_shared/controllers/Controller.ts";
import { AuthenticationService } from "../../_shared/services/AuthenticationService.ts";

// Define resource data interface
interface EventTypesResourceData {
  name: string;
  is_active: boolean;
  [key: string]: unknown;
}

export class EventTypesApiController extends Controller<EventTypesResourceData> {
  
    // Validation method
  private validateEventTypesData(
    data: EventTypesResourceData,
  ): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    // Validate required fields
    if (
      !data.name || typeof data.name !== "string" ||
      data.name.trim() === ""
    ) {
      errors.push("name is required and must be a non-empty string");
    }

        // Validate boolean fields if provided
    if (data.is_active !== undefined) {
      if (typeof data.is_active !== "boolean" && 
          typeof data.is_active !== "string" && 
          typeof data.is_active !== "number") {
        errors.push("is_active must be a boolean, string ('1'/'0'/'true'/'false'), or number (1/0)");
      } else if (typeof data.is_active === "string" && 
                 data.is_active !== "1" && 
                 data.is_active !== "0" &&
                 data.is_active.toLowerCase() !== "true" &&
                 data.is_active.toLowerCase() !== "false") {
        errors.push("is_active string value must be '1', '0', 'true', or 'false'");
      } else if (typeof data.is_active === "number" && 
                 data.is_active !== 1 && 
                 data.is_active !== 0) {
        errors.push("is_active number value must be 1 or 0");
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  // Validation method for updates (only validates present fields)
  private validateEventTypesDataForUpdate(
    data: Partial<EventTypesResourceData>,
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

    // Validate boolean fields if provided
    if (data.is_active !== undefined) {
      if (typeof data.is_active !== "boolean" && 
          typeof data.is_active !== "string" && 
          typeof data.is_active !== "number") {
        errors.push("is_active must be a boolean, string ('1'/'0'/'true'/'false'), or number (1/0)");
      } else if (typeof data.is_active === "string" && 
                 data.is_active !== "1" && 
                 data.is_active !== "0" &&
                 data.is_active.toLowerCase() !== "true" &&
                 data.is_active.toLowerCase() !== "false") {
        errors.push("is_active string value must be '1', '0', 'true', or 'false'");
      } else if (typeof data.is_active === "number" && 
                 data.is_active !== 1 && 
                 data.is_active !== 0) {
        errors.push("is_active number value must be 1 or 0");
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }
  
  // Boolean conversion helper for is_active field
  private convertBooleanValue(value: any): boolean {
    if (typeof value === "boolean") {
      return value;
    }
    if (typeof value === "string") {
      return value === "1" || value.toLowerCase() === "true";
    }
    if (typeof value === "number") {
      return value === 1;
    }
    return false;
  }

  // Core API methods
  override async get(id?: string, _req?: Request): Promise<Response> {
    this.logAction("EventTypesAPI GET", { id });

    const { client } = await AuthenticationService.authenticate(_req!);

    this.logAction(typeof client);

    if (id) {
      console.log(`API: Fetching event type with id: ${id}`);
      return client
        .from("event_types")
        .select("*")
        .eq("id", id)
        .is("deleted_at", null)
        .single()
        .then(({ data, error }) => {
          if (error) {
            return ResponseService.error(
              "Error fetching event type",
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

    console.log("API: Fetching all event types");
    return client
      .from("event_types")
      .select("*")
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (error) {
          return ResponseService.error(
            "Error fetching event types",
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
    data: EventTypesResourceData,
    _req?: Request,
  ): Promise<Response> {
    this.logAction("EventTypesAPI POST", { data });

    // Validate news category data
    const validation = this.validateEventTypesData(data);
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
    const eventTypeData = {
      name: data.name.trim(),
      is_active: this.convertBooleanValue(data.is_active),
    };

    console.log("API: Creating new event type", eventTypeData);

    return client
      .from("event_types")
      .insert(eventTypeData)
      .select()
      .single()
      .then(({ data, error }) => {
        if (error) {
          return ResponseService.error(
            "Error creating event type",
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
    data: Partial<EventTypesResourceData>,
    _req?: Request,
  ): Promise<Response> {
    this.logAction("EventTypesAPI PUT", { id, data });

    // Validate news category data (only validates present fields)
    const validation = this.validateEventTypesDataForUpdate(data);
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
    const eventTypeData: Record<string, any> = {
      updated_at: new Date().toISOString(),
    };

    // Only add name field if it was provided in the request
    if (data.name !== undefined) {
      eventTypeData.name = data.name.trim();
    }

    if (data.is_active !== undefined) {
      eventTypeData.is_active = this.convertBooleanValue(data.is_active);
    }

    console.log(`API: Updating event type with id: ${id}`, eventTypeData);

    return client
      .from("event_types")
      .update(eventTypeData)
      .eq("id", id)
      .is("deleted_at", null)
      .select()
      .single()
      .then(({ data, error }) => {
        if (error) {
          return ResponseService.error(
            "Error updating event type",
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
    this.logAction("EventTypesAPI DELETE", { id });

    const { client } = await AuthenticationService.authenticate(_req!);

    console.log(`API: Soft deleting event type with id: ${id}`);

    return client
      .from("event_types")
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
            "Error deleting event type",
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