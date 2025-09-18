import { ResponseService } from "../../_shared/services/ResponseService.ts";
import { ResponseType } from "../../_shared/services/ErrorsService.ts";
import { Controller } from "../../_shared/controllers/Controller.ts";
import { AuthenticationService } from "../../_shared/services/AuthenticationService.ts";

// Define resource data interface
interface EventTypesResourceData {
  name: string;
  is_active: boolean | string | number;
  [key: string]: unknown;
}

export class EventTypesApiController
  extends Controller<EventTypesResourceData> {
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

    // Validate boolean-like field
    const v = data.is_active;
    if (v !== undefined) {
      const isBoolLike = typeof v === "boolean" || typeof v === "string" ||
        typeof v === "number";
      if (!isBoolLike) {
        errors.push(
          "is_active must be a boolean, string ('1'/'0'/'true'/'false'), or number (1/0)",
        );
      } else if (typeof v === "string") {
        const s = v.toLowerCase();
        if (s !== "1" && s !== "0" && s !== "true" && s !== "false") {
          errors.push(
            "is_active string value must be '1', '0', 'true', or 'false'",
          );
        }
      } else if (typeof v === "number" && v !== 1 && v !== 0) {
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

    if (data.is_active !== undefined) {
      const v = data.is_active;
      const isBoolLike = typeof v === "boolean" || typeof v === "string" ||
        typeof v === "number";
      if (!isBoolLike) {
        errors.push(
          "is_active must be a boolean, string ('1'/'0'/'true'/'false'), or number (1/0)",
        );
      } else if (typeof v === "string") {
        const s = v.toLowerCase();
        if (s !== "1" && s !== "0" && s !== "true" && s !== "false") {
          errors.push(
            "is_active string value must be '1', '0', 'true', or 'false'",
          );
        }
      } else if (typeof v === "number" && v !== 1 && v !== 0) {
        errors.push("is_active number value must be 1 or 0");
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  // Boolean conversion helper for is_active field
  private convertBooleanValue(value: unknown): boolean {
    if (typeof value === "boolean") return value;
    if (typeof value === "string") {
      return value === "1" || value.toLowerCase() === "true";
    }
    if (typeof value === "number") return value === 1;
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

    // Validate input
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

    const eventTypeData = {
      name: data.name.trim(),
      is_active: this.convertBooleanValue(data.is_active),
      created_at: new Date().toISOString(),
    } as const;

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

    const updateData: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (data.name !== undefined) updateData.name = data.name.trim();
    if (data.is_active !== undefined) {
      updateData.is_active = this.convertBooleanValue(data.is_active);
    }

    return client
      .from("event_types")
      .update(updateData)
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
