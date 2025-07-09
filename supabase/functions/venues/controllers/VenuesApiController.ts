import { ResponseService } from "../../_shared/services/ResponseService.ts";
import { ResponseType } from "../../_shared/services/ErrorsService.ts";
import { Controller } from "../../_shared/controllers/Controller.ts";
import { AuthenticationService } from "../../_shared/services/AuthenticationService.ts";
import { SupabaseClient } from "../../_shared/supabase/supabaseClient.ts";

// Define venues data interface matching the database table
interface VenuesData {
  name?: string;
  contact_id?: string;
  venue_category_id?: string;
  latitude?: string;
  longitude?: string;
  country_id?: string;
  region_id?: string;
  city?: string;
  address?: string;
  is_active?: boolean;
  image_id?: string;
  // Additional fields for file uploads
  image_file?: File | Blob;
  image_base64?: string;
  [key: string]: unknown;
}
// Interface for the enriched response data
interface VenuesDataData extends VenuesData {
  news_category_title?: string;
  partner_company_name?: string;
  locale_label?: string;
  image_url?: string;
  image_error?: string;
}

// Define interface for contact data
interface ContactData {
  id: string;
  first_name: string;
  last_name: string;
  phone_no?: string;
  email?: string;
}

// Define interface for venue category data
interface VenueCategoryData {
  id: string;
  name: string;
}

// Define interface for country data
interface CountryData {
  id: string;
  name: string;
}

// Define interface for region data
interface RegionData {
  id: string;
  name: string;
}

// Define extended interface for venue data with related information
interface VenuesDataWithRelations extends VenuesData {
  contact?: ContactData;
  venue_category?: VenueCategoryData;
  country?: CountryData;
  region?: RegionData;
  contact_name?: string;
  venue_category_name?: string;
  country_name?: string;
  region_name?: string;
}

export class VenuesApiController extends Controller<VenuesData> {
  // UUID validation helper
  private isValidUUID(uuid: string): boolean {
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    return uuidRegex.test(uuid);
  }

  // Validation method
  private validateVenuesData(
    data: VenuesData,
  ): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    // Validate optional string fields
    if (data.name !== undefined && data.name !== null) {
      if (typeof data.name !== "string" || data.name.trim() === "") {
        errors.push("name must be a non-empty string if provided");
      }
    }

    if (data.latitude !== undefined && data.latitude !== null) {
      if (typeof data.latitude !== "string" || data.latitude.trim() === "") {
        errors.push("latitude must be a non-empty string if provided");
      }
    }

    if (data.longitude !== undefined && data.longitude !== null) {
      if (typeof data.longitude !== "string" || data.longitude.trim() === "") {
        errors.push("longitude must be a non-empty string if provided");
      }
    }

    if (data.city !== undefined && data.city !== null) {
      if (typeof data.city !== "string" || data.city.trim() === "") {
        errors.push("city must be a non-empty string if provided");
      }
    }

    if (data.address !== undefined && data.address !== null) {
      if (typeof data.address !== "string" || data.address.trim() === "") {
        errors.push("address must be a non-empty string if provided");
      }
    }

    // Validate UUID fields if provided
    if (data.contact_id !== undefined && data.contact_id !== null) {
      if (typeof data.contact_id === "string" && !this.isValidUUID(data.contact_id)) {
        errors.push("contact_id must be a valid UUID");
      }
    }

    if (data.venue_category_id !== undefined && data.venue_category_id !== null) {
      if (typeof data.venue_category_id === "string" && !this.isValidUUID(data.venue_category_id)) {
        errors.push("venue_category_id must be a valid UUID");
      }
    }

    if (data.country_id !== undefined && data.country_id !== null) {
      if (typeof data.country_id === "string" && !this.isValidUUID(data.country_id)) {
        errors.push("country_id must be a valid UUID");
      }
    }

    if (data.region_id !== undefined && data.region_id !== null) {
      if (typeof data.region_id === "string" && !this.isValidUUID(data.region_id)) {
        errors.push("region_id must be a valid UUID");
      }
    }

    if (data.image_id !== undefined && data.image_id !== null && typeof data.image_id !== "string") {
      errors.push("image_id must be a valid UUID");
    }

    // Validate boolean fields if provided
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

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  // Validation method for updates (only validates present fields)
  private validateVenuesDataForUpdate(
    data: Partial<VenuesData>,
  ): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    // Validate string fields if present
    if (data.name !== undefined && data.name !== null) {
      if (typeof data.name !== "string" || data.name.trim() === "") {
        errors.push("name must be a non-empty string if provided");
      }
    }

    if (data.latitude !== undefined && data.latitude !== null) {
      if (typeof data.latitude !== "string" || data.latitude.trim() === "") {
        errors.push("latitude must be a non-empty string if provided");
      }
    }

    if (data.longitude !== undefined && data.longitude !== null) {
      if (typeof data.longitude !== "string" || data.longitude.trim() === "") {
        errors.push("longitude must be a non-empty string if provided");
      }
    }

    if (data.city !== undefined && data.city !== null) {
      if (typeof data.city !== "string" || data.city.trim() === "") {
        errors.push("city must be a non-empty string if provided");
      }
    }

    if (data.address !== undefined && data.address !== null) {
      if (typeof data.address !== "string" || data.address.trim() === "") {
        errors.push("address must be a non-empty string if provided");
      }
    }

    // Validate UUID fields if present
    if (data.contact_id !== undefined && data.contact_id !== null) {
      if (typeof data.contact_id === "string" && !this.isValidUUID(data.contact_id)) {
        errors.push("contact_id must be a valid UUID");
      }
    }

    if (data.venue_category_id !== undefined && data.venue_category_id !== null) {
      if (typeof data.venue_category_id === "string" && !this.isValidUUID(data.venue_category_id)) {
        errors.push("venue_category_id must be a valid UUID");
      }
    }

    if (data.country_id !== undefined && data.country_id !== null) {
      if (typeof data.country_id === "string" && !this.isValidUUID(data.country_id)) {
        errors.push("country_id must be a valid UUID");
      }
    }

    if (data.region_id !== undefined && data.region_id !== null) {
      if (typeof data.region_id === "string" && !this.isValidUUID(data.region_id)) {
        errors.push("region_id must be a valid UUID");
      }
    }
    
    if (data.image_id !== undefined && data.image_id !== null && typeof data.image_id !== "string") {
      errors.push("image_id must be a valid UUID");
    }

    // Validate boolean fields if present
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

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  // Helper method to add related names to venue data
  private addRelatedNames(venue: any): any {
    if (venue.contact && venue.contact.first_name) {
      venue.contact_name = `${venue.contact.first_name} ${venue.contact.last_name || ''}`.trim();
    }
    if (venue.venue_category && venue.venue_category.name) {
      venue.venue_category_name = venue.venue_category.name;
    }
    if (venue.country && venue.country.name) {
      venue.country_name = venue.country.name;
    }
    if (venue.region && venue.region.name) {
      venue.region_name = venue.region.name;
    }
    return venue;
  }

  // Helper method to convert boolean values
  private convertBooleanValue(value: any): boolean {
    if (typeof value === "boolean") return value;
    if (typeof value === "string") return value === "1";
    if (typeof value === "number") return value === 1;
    return false;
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
        .from('venues-images')
        .upload(uploadFileName, fileData);

      if (uploadError) {
        console.error("Storage upload error:", uploadError);
        return null;
      }

      console.log("uploadImage: Upload successful, data:", uploadData);

      // Get public URL
      const { data: urlData } = client.storage
        .from('venues-images')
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
   private async getRelatedData(client: SupabaseClient, venueItem: any): Promise<any> {
    if (!venueItem) {
      return { venue_category: null, contact: null, country: null, region: null, image_id: null };
    }

    const promises = [];

    // Get category data
    if (venueItem.venue_category_id) {
      promises.push(
        client
          .from('venue_categories')
          .select('id, name')
          .eq('id', venueItem.venue_category_id)
          .single()
          .then(({ data, error }) => ({ venue_category: error ? null : data }))
      );
    } else {
      promises.push(Promise.resolve({ venue_category: null }));
    }

    // Get contact data
    if (venueItem.contact_id) {
      promises.push(
        client
          .from('contacts')
          .select('id, first_name, last_name, phone_no, email')
          .eq('id', venueItem.contact_id)    
          .single()
          .then(({ data, error }) => ({ contact: error ? null : data }))
      );
    } else {
      promises.push(Promise.resolve({ contact: null }));
    }

    // Get country data
    if (venueItem.country_id) {
      promises.push(
        client
          .from('countries')
          .select('id, name')
          .eq('id', venueItem.country_id)
          .single()
          .then(({ data, error }) => ({ country: error ? null : data }))
      );
    } else {
      promises.push(Promise.resolve({ country: null }));
    }

    // Get region data
    if (venueItem.region_id) {
      promises.push(
        client
          .from('regions')
          .select('id, name')
          .eq('id', venueItem.region_id)
          .single()
          .then(({ data, error }) => ({ region: error ? null : data }))
      );
    } else {
      promises.push(Promise.resolve({ region: null }));
    }

    // Get image data from storage
    if (venueItem.image_id) {
      promises.push(
        (async () => {
          try {
            // Try to access storage.objects table using correct schema
            const adminClient = SupabaseAdmin.initialize();
            const { data, error } = await adminClient
              .schema('storage')
              .from('objects')
              .select('id, name, metadata')
              .eq('id', venueItem.image_id)
              .single();
            
            if (error) {
              console.error("getRelatedData: Error querying storage objects:", error);
              // Try to list files in the bucket to find the one with matching ID
              const { data: files, error: listError } = await adminClient.storage
                .from('venues-images')
                .list('', {
                  limit: 1000,
                  offset: 0
                });
              
              if (!listError && files) {
                // Find file where the metadata contains our UUID or the filename contains our UUID
                const matchingFile = files.find(file => {
                  return file.id === venueItem.image_id || 
                         file.name.includes(venueItem.image_id);
                });
                
                if (matchingFile) {
                  return { image_id: matchingFile };
                }
              }
              
              console.log("getRelatedData: Could not find file for UUID:", venueItem.image_id);
              return { image_id: null, image_error: "Image file not found" };
            }
            
            return { image_id: data };
          } catch (err) {
            console.error("getRelatedData: Exception querying storage:", err);
            return { image_id: null, image_error: err instanceof Error ? err.message : String(err) };
          }
        })()
      );
    } else {
      promises.push(Promise.resolve({ image_id: null }));
    }

    const results = await Promise.all(promises);
    return Object.assign({}, ...results);
  }


  // Core API methods
  override async get(id?: string, _req?: Request): Promise<Response> {
    this.logAction("VenuesAPI GET", { id });

    const { client } = await AuthenticationService.authenticate(_req!);

    this.logAction(typeof client);

    if (id) {
      console.log(`API: Fetching venue with id: ${id}`);
      return client
        .from("venues")
        .select(`
          *,
          contact:contact_id(
            id,
            first_name,
            last_name,
            phone_no,
            email
          ),
          venue_category:venue_category_id(
            id,
            name
          ),
          country:country_id(
            id,
            name
          ),
          region:region_id(
            id,
            name
          )
        `)
        .eq("id", id)
        .is("deleted_at", null)
        .single()
        .then(({ data, error }) => {
          if (error) {
            return ResponseService.error(
              "Error fetching venue",
              error.code,
              400,
              error,
              ResponseType.API,
            );
          }

          // Add related names
          const venueWithRelatedNames = this.addRelatedNames(data);
          return ResponseService.success(
            venueWithRelatedNames,
            200,
            undefined,
            ResponseType.API,
          );
        });
    }

    console.log("API: Fetching all venues");
    return client
      .from("venues")
      .select(`
        *,
        contact:contact_id(
          id,
          first_name,
          last_name,
          phone_no,
          email
        ),
        venue_category:venue_category_id(
          id,
          name
        ),
        country:country_id(
          id,
          name
        ),
        region:region_id(
          id,
          name
        )
      `)
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (error) {
          return ResponseService.error(
            "Error fetching venues",
            error.code,
            400,
            error,
            ResponseType.API,
          );
        }

        // Add related names to each venue
        const venuesWithRelatedNames = data?.map((venue: any) => 
          this.addRelatedNames(venue)
        );

        return ResponseService.success(
          venuesWithRelatedNames,
          200,
          undefined,
          ResponseType.API,
        );
      });
  }
  
  override async post(
    data: VenuesData,
    _req?: Request,
  ): Promise<Response> {
    this.logAction("VenuesAPI POST", { data });

    // Validate venue data
    const validation = this.validateVenuesData(data);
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

    // Prepare data for insertion
    const venueData: Record<string, any> = {};

    // Add string fields if provided
    if (data.name !== undefined) {
      venueData.name = data.name ? data.name.trim() : null;
    }
    if (data.latitude !== undefined) {
      venueData.latitude = data.latitude ? data.latitude.trim() : null;
    }
    if (data.longitude !== undefined) {
      venueData.longitude = data.longitude ? data.longitude.trim() : null;
    }
    if (data.city !== undefined) {
      venueData.city = data.city ? data.city.trim() : null;
    }
    if (data.address !== undefined) {
      venueData.address = data.address ? data.address.trim() : null;
    }

    // Add UUID fields if provided
    if (data.contact_id !== undefined) {
      venueData.contact_id = data.contact_id || null;
    }
    if (data.venue_category_id !== undefined) {
      venueData.venue_category_id = data.venue_category_id || null;
    }
    if (data.country_id !== undefined) {
      venueData.country_id = data.country_id || null;
    }
    if (data.region_id !== undefined) {
      venueData.region_id = data.region_id || null;
    }

    // Add boolean fields if provided
    if (data.is_active !== undefined) {
      venueData.is_active = this.convertBooleanValue(data.is_active);
    }
    if (data.is_online !== undefined) {
      venueData.is_online = this.convertBooleanValue(data.is_online);
    }

    console.log("API: Creating new venue", venueData);

    return client
      .from("venues")
      .insert(venueData)
      .select(`
        *,
        contact:contact_id(
          id,
          first_name,
          last_name,
          phone_no,
          email
        ),
        venue_category:venue_category_id(
          id,
          name
        ),
        country:country_id(
          id,
          name
        ),
        region:region_id(
          id,
          name
        )
      `)
      .single()
      .then(({ data, error }) => {
        if (error) {
          return ResponseService.error(
            "Error creating venue",
            error.code,
            400,
            error,
            ResponseType.API,
          );
        }

        // Add related names
        const venueWithRelatedNames = this.addRelatedNames(data);

        return ResponseService.created(
          venueWithRelatedNames,
          data.id,
          ResponseType.API,
        );
      });
  }

  override async put(
    id: string,
    data: Partial<VenuesData>,
    _req?: Request,
  ): Promise<Response> {
    this.logAction("VenuesAPI PUT", { id, data });

    // Validate venue data (only validates present fields)
    const validation = this.validateVenuesDataForUpdate(data);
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
    const venueData: Record<string, any> = {
      updated_at: new Date().toISOString(),
    };

    // Add string fields if provided
    if (data.name !== undefined) {
      venueData.name = data.name ? data.name.trim() : null;
    }
    if (data.latitude !== undefined) {
      venueData.latitude = data.latitude ? data.latitude.trim() : null;
    }
    if (data.longitude !== undefined) {
      venueData.longitude = data.longitude ? data.longitude.trim() : null;
    }
    if (data.city !== undefined) {
      venueData.city = data.city ? data.city.trim() : null;
    }
    if (data.address !== undefined) {
      venueData.address = data.address ? data.address.trim() : null;
    }

    // Add UUID fields if provided
    if (data.contact_id !== undefined) {
      venueData.contact_id = data.contact_id || null;
    }
    if (data.venue_category_id !== undefined) {
      venueData.venue_category_id = data.venue_category_id || null;
    }
    if (data.country_id !== undefined) {
      venueData.country_id = data.country_id || null;
    }
    if (data.region_id !== undefined) {
      venueData.region_id = data.region_id || null;
    }

    // Add boolean fields if provided
    if (data.is_active !== undefined) {
      venueData.is_active = this.convertBooleanValue(data.is_active);
    }
    if (data.is_online !== undefined) {
      venueData.is_online = this.convertBooleanValue(data.is_online);
    }

    console.log(`API: Updating venue with id: ${id}`, venueData);

    return client
      .from("venues")
      .update(venueData)
      .eq("id", id)
      .is("deleted_at", null)
      .select(`
        *,
        contact:contact_id(
          id,
          first_name,
          last_name,
          phone_no,
          email
        ),
        venue_category:venue_category_id(
          id,
          name
        ),
        country:country_id(
          id,
          name
        ),
        region:region_id(
          id,
          name
        )
      `)
      .single()
      .then(({ data, error }) => {
        if (error) {
          return ResponseService.error(
            "Error updating venue",
            error.code,
            400,
            error,
            ResponseType.API,
          );
        }

        // Add related names
        const venueWithRelatedNames = this.addRelatedNames(data);

        return ResponseService.success(
          venueWithRelatedNames,
          200,
          undefined,
          ResponseType.API,
        );
      });
  }
  
  override async delete(id: string, _req?: Request): Promise<Response> {
    this.logAction("VenuesAPI DELETE", { id });

    const { client } = await AuthenticationService.authenticate(_req!);

    console.log(`API: Soft deleting venue with id: ${id}`);

    return client
      .from("venues")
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
            "Error deleting venue",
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