import { ResponseService } from "../../_shared/services/ResponseService.ts";
import { ResponseType } from "../../_shared/services/ErrorsService.ts";
import { Controller } from "../../_shared/controllers/Controller.ts";
import { AuthenticationService } from "../../_shared/services/AuthenticationService.ts";
import { SupabaseClient } from "../../_shared/supabase/supabaseClient.ts";

// Define events data interface matching the database table
interface EventsData {
  title?: string;
  description?: string;
  event_type_id?: string;
  venue_id?: string;
  start?: string; // ISO timestamp
  end?: string; // ISO timestamp
  schedule_type?: string;
  theme?: string;
  agenda?: string;
  price?: string;
  contact_person?: string;
  phone_no?: string;
  email?: string;
  age?: AgeRange | string | null; // JSON field
  capacity?: string;
  status?: string;
  event_image_id?: string;
  [key: string]: unknown;
}

// Define age range structure for JSON field
interface AgeRange {
  min?: number;
  max?: number;
  description?: string;
}

// Interface for the enriched response data
interface EventsResponseData extends EventsData {
  event_type_name?: string;
  venue_name?: string;
  venue_address?: string;
}

export class EventsApiController extends Controller<EventsData> {

  // UUID validation helper
  private isValidUUID(uuid: string): boolean {
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    return uuidRegex.test(uuid);
  }

  // Email validation helper
  private isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  // Timestamp validation helper
  private isValidTimestamp(timestamp: string): boolean {
    const date = new Date(timestamp);
    return !isNaN(date.getTime());
  }

  // Core API methods
  override async get(id?: string, _req?: Request): Promise<Response> {
    this.logAction("EventsAPI GET", { id });

    const { client } = await AuthenticationService.authenticate(_req!);

    if (id) {
      console.log(`API: Fetching event with id: ${id}`);
      return client
        .from("events")
        .select(`*`)
        .eq("id", id)
        .is("deleted_at", null)
        .single()
        .then(({ data, error }) => {
          if (error) {
            return ResponseService.error(
              "Error fetching event",
              error.code,
              400,
              error,
              ResponseType.API,
            );
          }

          if (!data) {
            return ResponseService.error(
              "Event not found",
              "NOT_FOUND",
              404,
              undefined,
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

    console.log("API: Fetching all events");
    return client
      .from("events")
      .select(`*`)
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (error) {
          return ResponseService.error(
            "Error fetching events",
            error.code,
            400,
            error,
            ResponseType.API,
          );
        }

        return ResponseService.success(
          data || [],
          200,
          undefined,
          ResponseType.API,
        );
      });
  }
  
  override async post(data: EventsData, _req?: Request): Promise<Response> {
    this.logAction("EventsAPI POST", { data });

    const { client } = await AuthenticationService.authenticate(_req!);

    // Prepare data for insertion
    const eventData: Record<string, any> = {};

    // Add fields if provided
    if (data.title !== undefined) {
      eventData.title = data.title ? data.title.trim() : null;
    }
    if (data.description !== undefined) {
      eventData.description = data.description ? data.description.trim() : null;
    }
    if (data.event_type_id !== undefined) {
      eventData.event_type_id = data.event_type_id || null;
    }
    if (data.venue_id !== undefined) {
      eventData.venue_id = data.venue_id || null;
    }
    if (data.start !== undefined) {
      eventData.start = data.start || null;
    }
    if (data.end !== undefined) {
      eventData.end = data.end || null;
    }
    if (data.schedule_type !== undefined) {
      eventData.schedule_type = data.schedule_type ? data.schedule_type.trim() : null;
    }
    if (data.theme !== undefined) {
      eventData.theme = data.theme ? data.theme.trim() : null;
    }
    if (data.agenda !== undefined) {
      eventData.agenda = data.agenda ? data.agenda.trim() : null;
    }
    if (data.price !== undefined) {
      eventData.price = data.price ? data.price.trim() : null;
    }
    if (data.contact_person !== undefined) {
      eventData.contact_person = data.contact_person ? data.contact_person.trim() : null;
    }
    if (data.phone_no !== undefined) {
      eventData.phone_no = data.phone_no ? data.phone_no.trim() : null;
    }
    if (data.email !== undefined) {
      eventData.email = data.email ? data.email.trim() : null;
    }
    if (data.age !== undefined) {
      eventData.age = data.age;
    }
    if (data.capacity !== undefined) {
      eventData.capacity = data.capacity ? data.capacity.trim() : null;
    }
    if (data.status !== undefined) {
      eventData.status = data.status ? data.status.trim() : null;
    }
    if (data.event_image_id !== undefined) {
      eventData.event_image_id = data.event_image_id || null;
    }

    console.log("API: Creating new event", eventData);

    return client
      .from("events")
      .insert(eventData)
      .select()
      .single()
      .then(({ data, error }) => {
        if (error) {
          return ResponseService.error(
            "Error creating event",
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
  
  override async put(id: string, data: Partial<EventsData>, _req?: Request): Promise<Response> {
    this.logAction("EventsAPI PUT", { id, data });

    const { client } = await AuthenticationService.authenticate(_req!);

    // Prepare data for update (only include fields that were sent)
    const eventData: Record<string, any> = {
      updated_at: new Date().toISOString(),
    };

    // Add fields if provided
    if (data.title !== undefined) {
      eventData.title = data.title ? data.title.trim() : null;
    }
    if (data.description !== undefined) {
      eventData.description = data.description ? data.description.trim() : null;
    }
    if (data.event_type_id !== undefined) {
      eventData.event_type_id = data.event_type_id || null;
    }
    if (data.venue_id !== undefined) {
      eventData.venue_id = data.venue_id || null;
    }
    if (data.start !== undefined) {
      eventData.start = data.start || null;
    }
    if (data.end !== undefined) {
      eventData.end = data.end || null;
    }
    if (data.schedule_type !== undefined) {
      eventData.schedule_type = data.schedule_type ? data.schedule_type.trim() : null;
    }
    if (data.theme !== undefined) {
      eventData.theme = data.theme ? data.theme.trim() : null;
    }
    if (data.agenda !== undefined) {
      eventData.agenda = data.agenda ? data.agenda.trim() : null;
    }
    if (data.price !== undefined) {
      eventData.price = data.price ? data.price.trim() : null;
    }
    if (data.contact_person !== undefined) {
      eventData.contact_person = data.contact_person ? data.contact_person.trim() : null;
    }
    if (data.phone_no !== undefined) {
      eventData.phone_no = data.phone_no ? data.phone_no.trim() : null;
    }
    if (data.email !== undefined) {
      eventData.email = data.email ? data.email.trim() : null;
    }
    if (data.age !== undefined) {
      eventData.age = data.age;
    }
    if (data.capacity !== undefined) {
      eventData.capacity = data.capacity ? data.capacity.trim() : null;
    }
    if (data.status !== undefined) {
      eventData.status = data.status ? data.status.trim() : null;
    }
    if (data.event_image_id !== undefined) {
      eventData.event_image_id = data.event_image_id || null;
    }

    console.log(`API: Updating event with id: ${id}`, eventData);

    return client
      .from("events")
      .update(eventData)
      .eq("id", id)
      .is("deleted_at", null)
      .select()
      .single()
      .then(({ data, error }) => {
        if (error) {
          return ResponseService.error(
            "Error updating event",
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
    this.logAction("EventsAPI DELETE", { id });

    const { client } = await AuthenticationService.authenticate(_req!);

    console.log(`API: Soft deleting event with id: ${id}`);

    return client
      .from("events")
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
            "Error deleting event",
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