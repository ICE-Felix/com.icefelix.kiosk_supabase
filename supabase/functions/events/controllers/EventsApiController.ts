import { ResponseService } from "../../_shared/services/ResponseService.ts";
import { ResponseType } from "../../_shared/services/ErrorsService.ts";
import { Controller } from "../../_shared/controllers/Controller.ts";
import { AuthenticationService } from "../../_shared/services/AuthenticationService.ts";
import { SupabaseClient } from "../../_shared/supabase/supabaseClient.ts";
import { SupabaseAdmin } from "../../_shared/supabase/supabaseAdmin.ts";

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
  capacity?: string;
  status?: string;
  event_image_id?: string;
  // Additional fields for file uploads
  image_file?: File | Blob;
  image_base64?: string;
  [key: string]: unknown;
}

// Interface for the enriched response data
interface EventResponseData extends EventsData {
  event_type_name?: string;
  venue_name?: string;
  image_url?: string;
  image_error?: string;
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

    // Validation method
  private validateEventsData(
    data: EventsData,
  ): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (data.title !== undefined && data.title !== null && typeof data.title !== "string") {
      errors.push("title must be a string");
    }

    if (data.description !== undefined && data.description !== null && typeof data.description !== "string") {
      errors.push("description must be a string");
    }

    if (data.event_image_id !== undefined && data.event_image_id !== null && typeof data.event_image_id !== "string") {
      errors.push("event_image_id must be a valid UUID");
    }

    if (data.schedule_type !== undefined && data.schedule_type !== null && typeof data.schedule_type !== "string") {
      errors.push("schedule_type must be a string");
    }

    if (data.theme !== undefined && data.theme !== null && typeof data.theme !== "string") {
      errors.push("theme must be a string");
    }

    if (data.agenda !== undefined && data.agenda !== null && typeof data.agenda !== "string") {
      errors.push("agenda must be a string");
    }

    if (data.price !== undefined && data.price !== null && typeof data.price !== "string") {
      errors.push("price must be a string");
    }

    if (data.contact_person !== undefined && data.contact_person !== null && typeof data.contact_person !== "string") {
      errors.push("contact_person must be a string");
    }

    if (data.phone_no !== undefined && data.phone_no !== null && typeof data.phone_no !== "string") {
      errors.push("phone_no must be a string");
    }

    if (data.email !== undefined && data.email !== null && typeof data.email !== "string") {
      errors.push("email must be a string");
    }

    if (data.capacity !== undefined && data.capacity !== null && typeof data.capacity !== "string") {
      errors.push("capacity must be a string");
    }

    if (data.status !== undefined && data.status !== null && typeof data.status !== "string") {
      errors.push("status must be a string");
    }

    // Validate optional UUID fields
    if (data.event_type_id !== undefined && data.event_type_id !== null && typeof data.event_type_id !== "string") {
      errors.push("event_type_id must be a valid UUID");
    }

    // Validate optional numeric fields
    if (data.venue_id !== undefined && data.venue_id !== null && typeof data.venue_id !== "string") {
      errors.push("venue_id must be a valid UUID");
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  // Validation method for updates (only validates present fields)
  private validateEventsDataForUpdate(
    data: Partial<EventsData>,
  ): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    // Validate title if present
    if (data.title !== undefined) {
      if (!data.title || typeof data.title !== "string" || data.title.trim() === "") {
        errors.push("title must be a non-empty string");
      }
    }

    // Validate event_type_id if present
    if (data.event_type_id !== undefined) {
      if (!data.event_type_id || typeof data.event_type_id !== "string") {
        errors.push("event_type_id must be a valid UUID");
      }
    }

    // Validate venue_id if present
    if (data.venue_id !== undefined) {
      if (!data.venue_id || typeof data.venue_id !== "string") {
        errors.push("venue_id must be a valid UUID");
      }
    }

    // Validate optional fields if present
    if (data.description !== undefined && typeof data.description !== "string") {
      errors.push("description must be a string");
    }

    if (data.agenda !== undefined && typeof data.agenda !== "string") {
      errors.push("agenda must be a string");
    }

    if (data.theme !== undefined && typeof data.theme !== "string") {
      errors.push("theme must be a string");
    }

    if (data.schedule_type !== undefined && typeof data.schedule_type !== "string") {
      errors.push("schedule_type must be a string");
    }

    if (data.price !== undefined && typeof data.price !== "string") {
      errors.push("price must be a string");
    }

    if (data.contact_person !== undefined && typeof data.contact_person !== "string") {
      errors.push("contact_person must be a string");
    }

    if (data.phone_no !== undefined && typeof data.phone_no !== "string") {
      errors.push("phone_no must be a string");
    }

    if (data.email !== undefined && typeof data.email !== "string") {
      errors.push("email must be a string");
    }

    if (data.event_image_id !== undefined && data.event_image_id !== null && typeof data.event_image_id !== "string") {
      errors.push("event_image_id must be a valid UUID");
    }

    if (data.capacity !== undefined && data.capacity !== null && typeof data.capacity !== "string") {
      errors.push("capacity must be a string");
    }

    if (data.status !== undefined && typeof data.status !== "string") {
      errors.push("status must be a string");
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  // Helper method to upload image to storage
  private async uploadImage(
    client: SupabaseClient,
    imageData: File | Blob | string,
    fileName: string
  ): Promise<{ path: string; url: string; id?: string } | null> {
    try {
      console.log("uploadImage: Starting upload, fileName:", fileName);
      let fileData: File | Blob;
      
      if (typeof imageData === 'string') {
        // Handle base64 data
        console.log("uploadImage: Processing base64 data");
        const base64Data = imageData.replace(/^data:image\/[a-z]+;base64,/, '');
        const bytes = Uint8Array.from(atob(base64Data), c => c.charCodeAt(0));
        fileData = new Blob([bytes], { type: 'image/jpeg' });
      } else {
        console.log("uploadImage: Processing file/blob data");
        fileData = imageData;
      }

      const uploadFileName = `${Date.now()}-${fileName}`;
      console.log("uploadImage: Uploading with filename:", uploadFileName);

      // Upload to storage
      const { data: uploadData, error: uploadError } = await client.storage
        .from('events-images')
        .upload(uploadFileName, fileData);

      if (uploadError) {
        console.error("Storage upload error:", uploadError);
        return null;
      }

      console.log("uploadImage: Upload successful, data:", uploadData);

      // Get public URL
      const { data: urlData } = client.storage
        .from('events-images')
        .getPublicUrl(uploadData.path);

      console.log("uploadImage: Public URL data:", urlData);

      // The upload response already includes the UUID we need!
      const storageId = (uploadData as any).id;
      console.log("uploadImage: Storage ID from upload response:", storageId);

      const result = {
        path: uploadData.path,
        url: urlData.publicUrl,
        id: storageId
      };

      console.log("uploadImage: Returning result:", result);
      return result;
    } catch (error) {
      console.error("Error uploading image:", error);
      return null;
    }
  }

  // Helper method to get related data separately
  private async getRelatedData(client: SupabaseClient, eventsItem: any): Promise<any> {
    if (!eventsItem) {
      return { event_type: null, venue: null, event_image: null };
    }

    const promises = [];

    // Get category data
    if (eventsItem.event_type_id) {
      promises.push(
        client
          .from('event_types')
          .select('id, name')
          .eq('id', eventsItem.event_type_id)
          .single()
          .then(({ data, error }) => ({ event_type: error ? null : data }))
      );
    } else {
      promises.push(Promise.resolve({ event_type: null }));
    }

    // Get venue data
    if (eventsItem.venue_id) {
      promises.push(
        client
          .from('venues')
          .select('id, name, address')
          .eq('id', eventsItem.venue_id)
          .single()
          .then(({ data, error }) => ({ venue: error ? null : data }))
      );
    } else {
      promises.push(Promise.resolve({ venue: null }));
    }
        // Get image data from storage
    if (eventsItem.event_image_id) {
      promises.push(
        (async () => {
          try {
            // Try to access storage.objects table using correct schema
            const adminClient = SupabaseAdmin.initialize();
            const { data, error } = await adminClient
              .schema('storage')
              .from('objects')
              .select('id, name, metadata')
              .eq('id', eventsItem.event_image_id)
              .single();
            
            if (error) {
              console.error("getRelatedData: Error querying storage objects:", error);
              // Try to list files in the bucket to find the one with matching ID
              const { data: files, error: listError } = await adminClient.storage
                .from('events-images')
                .list('', {
                  limit: 1000,
                  offset: 0
                });
              
              if (!listError && files) {
                // Find file where the metadata contains our UUID or the filename contains our UUID
                const matchingFile = files.find(file => {
                  return file.id === eventsItem.event_image_id || 
                         file.name.includes(eventsItem.event_image_id);
                });
                
                if (matchingFile) {
                  return { event_image: matchingFile };
                }
              }
              
              console.log("getRelatedData: Could not find file for UUID:", eventsItem.event_image_id);
              return { event_image: null, image_error: "Image file not found" };
            }
            
            return { event_image: data };
          } catch (err) {
            console.error("getRelatedData: Exception querying storage:", err);
            return { event_image: null, image_error: err instanceof Error ? err.message : String(err) };
          }
        })()
      );
    } else {
      promises.push(Promise.resolve({ event_image: null }));
    }

    const results = await Promise.all(promises);
    return Object.assign({}, ...results);
  }

  // Helper method to enrich events data with computed fields
  private async enrichEventsData(client: SupabaseClient, eventItem: any, uploadedImagePath?: string): Promise<EventResponseData> {
    const enriched: EventResponseData = { ...eventItem };

    // Get related data
    const relatedData = await this.getRelatedData(client, eventItem);

    // Add event_type_name
    if (relatedData.event_type?.name) {
      enriched.event_type_name = relatedData.event_type.name;
    }

    // Add venue_name
    if (relatedData.venue?.name) {
      enriched.venue_name = relatedData.venue.name;
    }

    // Add image_url (construct from storage path)
    if (uploadedImagePath) {
      // For just-uploaded images, use the provided path
      const supabaseUrl = Deno.env.get('SUPABASE_URL');
      enriched.image_url = `${supabaseUrl}/storage/v1/object/public/events-images/${uploadedImagePath}`;
    } else if (eventItem.event_image_id && relatedData.event_image?.name) {
      // event_image_id is a UUID, use the name from storage objects table
      const supabaseUrl = Deno.env.get('SUPABASE_URL');
      enriched.image_url = `${supabaseUrl}/storage/v1/object/public/events-images/${relatedData.event_image.name}`;
    } else if (eventItem.event_image_id && relatedData.image_error) {
      // Add error information if image lookup failed
      enriched.image_error = relatedData.image_error;
    }

    return enriched;
  }

  // Core API methods
  override async get(id?: string, _req?: Request): Promise<Response> {
    this.logAction("EventsAPI GET", { id });

    const { client } = await AuthenticationService.authenticate(_req!);

    // Extract query parameters from the request URL
    let eventTypeId: string | null = null;
    let venueId: string | null = null;
    let searchTerm: string | null = null;
    let limit = 20; // Default limit
    let offset = 0; // Default offset
    let page: number | null = null;

    if (_req) {
      const url = new URL(_req.url);
      eventTypeId = url.searchParams.get('event_type_id');
      venueId = url.searchParams.get('venue_id');
      searchTerm = url.searchParams.get('search');
      
      console.log("DEBUG: Raw URL parameters:", {
        event_type_id: eventTypeId,
        venue_id: venueId,
        search: searchTerm,
        limit: url.searchParams.get('limit'),
        offset: url.searchParams.get('offset'),
        page: url.searchParams.get('page'),
        fullUrl: _req.url
      });
      
      // Parse pagination parameters
      const limitParam = url.searchParams.get('limit');
      const offsetParam = url.searchParams.get('offset');
      const pageParam = url.searchParams.get('page');

      if (limitParam) {
        const parsedLimit = parseInt(limitParam, 10);
        if (!isNaN(parsedLimit) && parsedLimit > 0 && parsedLimit <= 100) {
          limit = parsedLimit;
        }
      }

      if (offsetParam) {
        const parsedOffset = parseInt(offsetParam, 10);
        if (!isNaN(parsedOffset) && parsedOffset >= 0) {
          offset = parsedOffset;
        }
      }

      if (pageParam) {
        const parsedPage = parseInt(pageParam, 10);
        if (!isNaN(parsedPage) && parsedPage >= 1) {
          page = parsedPage;
          offset = (page - 1) * limit;
        }
      }

      // Clean and validate search term
      if (searchTerm) {
        searchTerm = searchTerm.trim();
        if (searchTerm.length === 0) {
          searchTerm = null;
        }
      }
    }

    console.log("DEBUG: Processed parameters:", {
      eventTypeId,
      venueId,  
      searchTerm,
      limit,
      offset,
      page
    });

    if (id) {
      console.log(`API: Fetching event with id: ${id}`);
      return client
        .from("events")
        .select(`*`)
        .eq("id", id)
        .is("deleted_at", null)
        .single()
        .then(async ({ data, error }) => {
          if (error) {
            return ResponseService.error(
              "Error fetching event",
              error.code,
              400,
              error,
              ResponseType.API,
            );
          }

          console.log("Raw single events data from database:", data);

          if (!data) {
            return ResponseService.error(
              "Event not found",
              "NOT_FOUND",
              404,
              undefined,
              ResponseType.API,
            );
          }

          const enrichedData = await this.enrichEventsData(client, data);

          return ResponseService.success(
            enrichedData,
            200,
            undefined,
            ResponseType.API,
          );
        });
    }

    // Build base query for counting total items
    let countQuery = client
      .from("events")
      .select("*", { count: "exact", head: true })
      .is("deleted_at", null);

    // Build query for fetching multiple events items
    let query = client
      .from("events")
      .select(`*`)
      .is("deleted_at", null);

    // Add category filter if provided
    if (eventTypeId) {
      console.log("DEBUG: Adding event_type_id filter:", eventTypeId);
      query = query.eq("event_type_id", eventTypeId);
      countQuery = countQuery.eq("event_type_id", eventTypeId);
    }

    // Add venue filter if provided
    if (venueId) {
      console.log("DEBUG: Adding venue_id filter:", venueId);
      query = query.eq("venue_id", venueId);
      countQuery = countQuery.eq("venue_id", venueId);
    }

    // Add search filter if provided
    if (searchTerm) {
      console.log("DEBUG: Adding search filter:", searchTerm);
      
      // Simple approach: Search in title field first, then extend if needed
      const searchPattern = `%${searchTerm}%`;
      console.log("DEBUG: Search pattern:", searchPattern);
      
      // Method 1: Try PostgreSQL text search syntax
      try {
        // Using proper PostgREST syntax for OR conditions
        query = query.or(`title.ilike.${searchPattern},description.ilike.${searchPattern},agenda.ilike.${searchPattern}`);
        countQuery = countQuery.or(`title.ilike.${searchPattern},description.ilike.${searchPattern},agenda.ilike.${searchPattern}`);
        console.log("DEBUG: PostgREST OR search applied");
      } catch (error) {
        console.error("DEBUG: PostgREST OR failed, trying simple title search:", error);
        
        // Fallback: Simple title search
        query = query.ilike("title", searchPattern);
        countQuery = countQuery.ilike("title", searchPattern);
        console.log("DEBUG: Fallback to simple title search");
      }
    }

    // Log the current operation
    const logParams = [];
    if (eventTypeId) logParams.push(`event_type_id: ${eventTypeId}`);
    if (venueId) logParams.push(`venue_id: ${venueId}`);
    if (searchTerm) logParams.push(`search: "${searchTerm}"`);
    logParams.push(`limit: ${limit}, offset: ${offset}`);

    if (logParams.length > 0) {
      console.log(`API: Fetching events with ${logParams.join(', ')}`);
    } else {
      console.log(`API: Fetching all events with pagination (limit: ${limit}, offset: ${offset})`);
    }

    // Get total count first
    console.log("DEBUG: Executing count query...");
    const countResult = await countQuery;
    console.log("DEBUG: Count query result:", countResult);
    const totalCount = countResult.count || 0;

    // Apply pagination and execute main query
    console.log("DEBUG: Executing main query with range:", { offset, end: offset + limit - 1 });
    return query
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1)
      .then(async ({ data, error }) => {
        if (error) {
          console.log("DEBUG: Query error:", error);
          return ResponseService.error(
            "Error fetching events",
            error.code,
            400,
            error,
            ResponseType.API,
          );
        }

        console.log("DEBUG: Raw data from database:", data);
        console.log("DEBUG: Data length:", data?.length);

        // Check if data exists and is an array
        if (!data || !Array.isArray(data)) {
          console.log("No data returned or data is not an array");
          return ResponseService.success(
            [],
            200,
            {
              pagination: {
                total: totalCount,
                limit: limit,
                offset: offset,
                page: page || Math.floor(offset / limit) + 1,
                totalPages: Math.ceil(totalCount / limit),
                hasNext: offset + limit < totalCount,
                hasPrevious: offset > 0
              },
              filters: {
                event_type_id: eventTypeId,
                venue_id: venueId,
                search: searchTerm
              }
            },
            ResponseType.API,
          );
        }

        // Enrich all events items
        const enrichedData = await Promise.all(
          data.map(async (eventsItem: any) => {
            console.log("Processing eventsItem:", eventsItem);
            if (!eventsItem) {
              console.log("eventsItem is null or undefined");
              return null;
            }
            return await this.enrichEventsData(client, eventsItem);
          })
        );

        // Filter out null values
        const validEnrichedData = enrichedData.filter(item => item !== null);

        // Return data with pagination metadata
        return ResponseService.success(
          validEnrichedData,
          200,
          {
            pagination: {
              total: totalCount,
              limit: limit,
              offset: offset,
              page: page || Math.floor(offset / limit) + 1,
              totalPages: Math.ceil(totalCount / limit),
              hasNext: offset + limit < totalCount,
              hasPrevious : offset > 0
            },
            filters: {
              event_type_id: eventTypeId,
              venue_id: venueId,
              search: searchTerm
            }
          },
          ResponseType.API,
        );
      });
  }

  override async post(
    data: EventsData,
    _req?: Request,
  ): Promise<Response> {
    this.logAction("EventsAPI POST", { data });

    // Validate events data
    const validation = this.validateEventsData(data);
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

    // Handle image upload if provided
    let imageStoragePath = null;
    let imageStorageId = null;
    if (data.image_file || data.image_base64) {
      console.log("API: Image upload detected for POST");
      const imageData = data.image_file || data.image_base64!;
      const fileName = data.image_file instanceof File ? data.image_file.name : 'uploaded-image.jpg';
      const uploadResult = await this.uploadImage(client, imageData, fileName);
      
      if (uploadResult) {
        imageStoragePath = uploadResult.path;
        imageStorageId = uploadResult.id;
        console.log("API: Image uploaded successfully, path:", imageStoragePath);
        console.log("API: Image storage ID:", imageStorageId);
      } else {
        console.log("API: Image upload failed");
      }
    }

    // Prepare data for insertion
    const eventsData: Partial<EventsData> = {
      title: data.title?.trim() || undefined,
      description: data.description?.trim() || undefined,
      event_type_id: data.event_type_id,
      venue_id: data.venue_id,
      //start: data.start || undefined,
      //end: data.end || undefined,
      schedule_type: data.schedule_type?.trim() || undefined,
      theme: data.theme?.trim() || undefined,
      agenda: data.agenda?.trim() || undefined,
      price: data.price?.trim() || undefined,
      contact_person: data.contact_person?.trim() || undefined,
      phone_no: data.phone_no?.trim() || undefined,
      email: data.email?.trim() || undefined,
      capacity: data.capacity?.trim() || undefined,
      status: data.status?.trim() || undefined,
      event_image_id: imageStorageId || data.event_image_id || undefined,
    };

    console.log("API: Creating new event", eventsData);
    console.log("API: imageStorageId value:", imageStorageId);
    console.log("API: imageStoragePath value:", imageStoragePath);

    return client
      .from("events")
      .insert(eventsData)
      .select()
      .single()
      .then(async ({ data, error }) => {
        if (error) {
          return ResponseService.error(
            "Error creating event",
            error.code,
            400,
            error,
            ResponseType.API,
          );
        }

        // Enrich the created data to include image_url and other computed fields
        const enrichedData = await this.enrichEventsData(client, data, imageStoragePath || undefined);

        return ResponseService.created(
          enrichedData,
          data.id,
          ResponseType.API,
        );
      });
  }

  override async put(
    id: string,
    data: Partial<EventsData>,
    _req?: Request,
  ): Promise<Response> {
    this.logAction("EventsAPI PUT", { id, data });

    // Validate events data (only validates present fields)
    const validation = this.validateEventsDataForUpdate(data);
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

    // Handle image upload if provided
    let imageStoragePath = null;
    let imageStorageId = null;
    if (data.image_file || data.image_base64) {
      console.log("API: Image upload detected for PUT");
      const imageData = data.image_file || data.image_base64!;
      const fileName = data.image_file instanceof File ? data.image_file.name : 'uploaded-image.jpg';
      const uploadResult = await this.uploadImage(client, imageData, fileName);
      
      if (uploadResult) {
        imageStoragePath = uploadResult.path;
        imageStorageId = uploadResult.id;
        console.log("API: Image uploaded successfully for PUT, path:", imageStoragePath);
        console.log("API: Image storage ID for PUT:", imageStorageId);
      } else {
        console.log("API: Image upload failed for PUT");
      }
    }

    // Prepare data for update (only include fields that were sent)
    const eventsData: Record<string, any> = {
      updated_at: new Date().toISOString(),
    };

    // Only add fields if they were provided in the request
    if (data.title !== undefined) {
      eventsData.title = data.title.trim();
    }
    if (data.event_type_id !== undefined) {
      eventsData.event_type_id = data.event_type_id;
    }
    if (data.venue_id !== undefined) {
      eventsData.venue_id = data.venue_id;
    }
   /* if (data.start !== undefined) {
      eventsData.start = data.start;
    }
    if (data.end !== undefined) {
      eventsData.end = data.end;
    }*/
    if (data.schedule_type !== undefined) {
      eventsData.schedule_type = data.schedule_type;
    }
    if (data.theme !== undefined) {
      eventsData.theme = data.theme;
    }
    if (data.agenda !== undefined) {
      eventsData.agenda = data.agenda;
    }
    if (data.price !== undefined) {
      eventsData.price = data.price;
    }
    if (data.contact_person !== undefined) {
      eventsData.contact_person = data.contact_person;
    }
    if (data.phone_no !== undefined) {
      eventsData.phone_no = data.phone_no;
    }
    if (data.email !== undefined) {
      eventsData.email = data.email;
    }
    if (data.capacity !== undefined) {
      eventsData.capacity = data.capacity;
    }
    if (data.status !== undefined) {
      eventsData.status = data.status;
    }
    if (data.event_image_id !== undefined) {
      eventsData.event_image_id = data.event_image_id;
    }

    // If an image was uploaded, store its UUID in event_image_id
    if (imageStorageId) {
      eventsData.event_image_id = imageStorageId;
    }

    console.log(`API: Updating event with id: ${id}`, eventsData);

    return client
      .from("events")
      .update(eventsData)
      .eq("id", id)
      .is("deleted_at", null)
      .select()
      .single()
      .then(async ({ data, error }) => {
        if (error) {
          return ResponseService.error(
            "Error updating event",
            error.code,
            400,
            error,
            ResponseType.API,
          );
        }

        // Enrich the updated data to include image_url and other computed fields
        const enrichedData = await this.enrichEventsData(client, data, imageStoragePath || undefined);

        return ResponseService.success(
          enrichedData,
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