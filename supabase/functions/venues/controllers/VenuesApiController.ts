import { ResponseService } from "../../_shared/services/ResponseService.ts";
import { ResponseType } from "../../_shared/services/ErrorsService.ts";
import { Controller } from "../../_shared/controllers/Controller.ts";
import { AuthenticationService } from "../../_shared/services/AuthenticationService.ts";
import { SupabaseClient } from "../../_shared/supabase/supabaseClient.ts";
import { SupabaseAdmin } from "../../_shared/supabase/supabaseAdmin.ts";

// Define venues data interface matching the database table
interface VenuesData {
  name?: string;
  description?: string;
  contact_id?: string;
  venue_category_id?: string | string[]; // Support both single UUID and array of UUIDs
  attribute_ids?: string | string[]; // Support both single UUID and array of UUIDs
  location_latitude?: string;
  location_longitude?: string;
  address?: string;
  phone_no?: string;
  email?: string;
  order_display?: string;
  is_active?: boolean | string | number;
  //gallery_id?: string;
  business_hours?: BusinessHours | string | null;
  image_featured_id?: string;
  // Additional fields for file uploads
  image_file?: File | Blob;
  image_base64?: string;
  [key: string]: unknown;
}

// Define business hours structure
interface DaySchedule {
  enabled: boolean;
  open: string;
  close: string;
}

interface BusinessHours {
  monday: DaySchedule;
  tuesday: DaySchedule;
  wednesday: DaySchedule;
  thursday: DaySchedule;
  friday: DaySchedule;
  saturday: DaySchedule;
  sunday: DaySchedule;
}

// Interface for the enriched response data
interface VenueResponseData extends VenuesData {
  venue_category_titles?: string[]; // Array of category titles
  attribute_names?: string[]; // Array of attribute names
  contact_name?: string;
  image_url?: string;
  image_error?: string;
}

export class VenuesApiController extends Controller<VenuesData> {
  // UUID validation helper
  private isValidUUID(uuid: string): boolean {
    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    return uuidRegex.test(uuid);
  }

  // Helper method to validate venue_category_id (single UUID or array of UUIDs)
  private validateVenueCategoryId(
    venue_category_id: string | string[],
  ): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (typeof venue_category_id === "string") {
      // Single UUID
      if (!this.isValidUUID(venue_category_id)) {
        errors.push("venue_category_id must be a valid UUID");
      }
    } else if (Array.isArray(venue_category_id)) {
      // Array of UUIDs
      if (venue_category_id.length === 0) {
        errors.push("venue_category_id array cannot be empty");
      } else {
        venue_category_id.forEach((uuid, index) => {
          if (typeof uuid !== "string" || !this.isValidUUID(uuid)) {
            errors.push(`venue_category_id[${index}] must be a valid UUID`);
          }
        });
      }
    } else {
      errors.push(
        "venue_category_id must be a valid UUID string or array of UUID strings",
      );
    }

    return { isValid: errors.length === 0, errors };
  }

  // Helper method to normalize venue_category_id for database storage
  private normalizeVenueCategoryId(
    venue_category_id: string | string[],
  ): string[] {
    if (typeof venue_category_id === "string") {
      return [venue_category_id];
    }
    return venue_category_id;
  }

  // Helper method to validate attribute_ids (single UUID or array of UUIDs)
  private validateAttributeIds(
    attribute_ids: string | string[],
  ): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (typeof attribute_ids === "string") {
      // Single UUID
      if (!this.isValidUUID(attribute_ids)) {
        errors.push("attribute_ids must be a valid UUID");
      }
    } else if (Array.isArray(attribute_ids)) {
      // Array of UUIDs
      if (attribute_ids.length === 0) {
        errors.push("attribute_ids array cannot be empty");
      } else {
        attribute_ids.forEach((uuid, index) => {
          if (typeof uuid !== "string" || !this.isValidUUID(uuid)) {
            errors.push(`attribute_ids[${index}] must be a valid UUID`);
          }
        });
      }
    } else {
      errors.push(
        "attribute_ids must be a valid UUID string or array of UUID strings",
      );
    }

    return { isValid: errors.length === 0, errors };
  }

  // Helper method to normalize attribute_ids for database storage
  private normalizeAttributeIds(attribute_ids: string | string[]): string[] {
    if (typeof attribute_ids === "string") {
      return [attribute_ids];
    }
    return attribute_ids;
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

  // Time format validation helper (HH:MM format)
  private isValidTimeFormat(time: string): boolean {
    const timeRegex = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/;
    return timeRegex.test(time);
  }

  // Validate business hours structure
  private validateBusinessHours(
    businessHours: any,
  ): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!businessHours) {
      return { isValid: true, errors: [] }; // Business hours is optional
    }

    // If it's a string, try to parse it as JSON
    let parsedBusinessHours: any;
    if (typeof businessHours === "string") {
      try {
        parsedBusinessHours = JSON.parse(businessHours);
      } catch (e) {
        errors.push("business_hours must be valid JSON string");
        return { isValid: false, errors };
      }
    } else {
      parsedBusinessHours = businessHours;
    }

    // Check if it's an object
    if (
      typeof parsedBusinessHours !== "object" || parsedBusinessHours === null
    ) {
      errors.push("business_hours must be an object");
      return { isValid: false, errors };
    }

    // Valid day names
    const validDays = [
      "monday",
      "tuesday",
      "wednesday",
      "thursday",
      "friday",
      "saturday",
      "sunday",
    ];

    // Check that all required days are present
    for (const day of validDays) {
      if (!parsedBusinessHours[day]) {
        errors.push(`business_hours must include '${day}' schedule`);
        continue;
      }

      const daySchedule = parsedBusinessHours[day];

      // Validate day schedule structure
      if (typeof daySchedule !== "object" || daySchedule === null) {
        errors.push(`business_hours.${day} must be an object`);
        continue;
      }

      // Check required fields
      if (typeof daySchedule.enabled !== "boolean") {
        errors.push(`business_hours.${day}.enabled must be a boolean`);
      }

      if (
        typeof daySchedule.open !== "string" ||
        !this.isValidTimeFormat(daySchedule.open)
      ) {
        errors.push(
          `business_hours.${day}.open must be a valid time format (HH:MM)`,
        );
      }

      if (
        typeof daySchedule.close !== "string" ||
        !this.isValidTimeFormat(daySchedule.close)
      ) {
        errors.push(
          `business_hours.${day}.close must be a valid time format (HH:MM)`,
        );
      }

      // Validate that close time is after open time (if both are valid)
      if (
        daySchedule.enabled && this.isValidTimeFormat(daySchedule.open) &&
        this.isValidTimeFormat(daySchedule.close)
      ) {
        const openTime = daySchedule.open.split(":").map(Number);
        const closeTime = daySchedule.close.split(":").map(Number);
        const openMinutes = openTime[0] * 60 + openTime[1];
        const closeMinutes = closeTime[0] * 60 + closeTime[1];

        if (openMinutes >= closeMinutes) {
          errors.push(`business_hours.${day}.close must be after open time`);
        }
      }
    }

    // Check for any extra properties
    for (const key in parsedBusinessHours) {
      if (!validDays.includes(key)) {
        errors.push(
          `business_hours contains invalid day: '${key}'. Valid days are: ${
            validDays.join(", ")
          }`,
        );
      }
    }

    return { isValid: errors.length === 0, errors };
  }

  // Convert business hours to proper format for database storage
  private processBusinessHours(businessHours: any): string | null {
    console.log("processBusinessHours: Input data:", businessHours);
    console.log("processBusinessHours: Input type:", typeof businessHours);

    if (!businessHours) {
      console.log(
        "processBusinessHours: No business hours provided, returning null",
      );
      return null;
    }

    // If it's already a string, validate and return
    if (typeof businessHours === "string") {
      console.log("processBusinessHours: Processing string input");
      const validation = this.validateBusinessHours(businessHours);
      if (!validation.isValid) {
        console.error(
          "processBusinessHours: String validation failed:",
          validation.errors,
        );
        throw new Error(
          `Invalid business hours: ${validation.errors.join(", ")}`,
        );
      }
      console.log("processBusinessHours: String validation passed");
      return businessHours;
    }

    // If it's an object, normalize it first, then validate and convert to JSON string
    console.log("processBusinessHours: Processing object input");
    const normalizedBusinessHours = this.normalizeBusinessHours(businessHours);
    console.log(
      "processBusinessHours: Normalized business hours:",
      normalizedBusinessHours,
    );

    const validation = this.validateBusinessHours(normalizedBusinessHours);
    if (!validation.isValid) {
      console.error(
        "processBusinessHours: Object validation failed:",
        validation.errors,
      );
      throw new Error(
        `Invalid business hours: ${validation.errors.join(", ")}`,
      );
    }

    const result = JSON.stringify(normalizedBusinessHours);
    console.log("processBusinessHours: Final result:", result);
    return result;
  }

  // Helper method to normalize business hours data
  private normalizeBusinessHours(businessHours: any): any {
    console.log("normalizeBusinessHours: Input:", businessHours);

    if (!businessHours || typeof businessHours !== "object") {
      console.log(
        "normalizeBusinessHours: Invalid input, returning empty object",
      );
      return {};
    }

    const validDays = [
      "monday",
      "tuesday",
      "wednesday",
      "thursday",
      "friday",
      "saturday",
      "sunday",
    ];
    const defaultDaySchedule = {
      enabled: false,
      open: "09:00",
      close: "17:00",
    };

    const normalized: any = {};

    // Process each day
    for (const day of validDays) {
      if (businessHours[day]) {
        const daySchedule = businessHours[day];

        // Normalize the day schedule
        normalized[day] = {
          enabled: this.normalizeBoolean(daySchedule.enabled),
          open: this.normalizeTime(daySchedule.open) || defaultDaySchedule.open,
          close: this.normalizeTime(daySchedule.close) ||
            defaultDaySchedule.close,
        };
      } else {
        // Fill in missing days with default values
        normalized[day] = { ...defaultDaySchedule };
      }
    }

    console.log("normalizeBusinessHours: Normalized result:", normalized);
    return normalized;
  }

  // Helper method to normalize boolean values
  private normalizeBoolean(value: any): boolean {
    if (typeof value === "boolean") {
      return value;
    }
    if (typeof value === "string") {
      return value.toLowerCase() === "true" || value === "1";
    }
    if (typeof value === "number") {
      return value === 1;
    }
    return false;
  }

  // Helper method to normalize time format
  private normalizeTime(time: any): string | null {
    if (typeof time !== "string") {
      return null;
    }

    // Remove spaces and convert to lowercase
    const cleanTime = time.trim();

    // Check if it's already in HH:MM format
    if (this.isValidTimeFormat(cleanTime)) {
      return cleanTime;
    }

    // Try to parse different formats
    const timeRegex = /^(\d{1,2}):?(\d{2})?$/;
    const match = cleanTime.match(timeRegex);

    if (match) {
      const hours = parseInt(match[1], 10);
      const minutes = match[2] ? parseInt(match[2], 10) : 0;

      if (hours >= 0 && hours <= 23 && minutes >= 0 && minutes <= 59) {
        return `${hours.toString().padStart(2, "0")}:${
          minutes.toString().padStart(2, "0")
        }`;
      }
    }

    return null;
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

    if (data.description !== undefined && data.description !== null) {
      if (
        typeof data.description !== "string" || data.description.trim() === ""
      ) {
        errors.push("description must be a non-empty string if provided");
      }
    }

    if (
      data.location_latitude !== undefined && data.location_latitude !== null
    ) {
      if (
        typeof data.location_latitude !== "string" ||
        data.location_latitude.trim() === ""
      ) {
        errors.push("location_latitude must be a non-empty string if provided");
      }
    }

    if (
      data.location_longitude !== undefined && data.location_longitude !== null
    ) {
      if (
        typeof data.location_longitude !== "string" ||
        data.location_longitude.trim() === ""
      ) {
        errors.push(
          "location_longitude must be a non-empty string if provided",
        );
      }
    }

    if (data.phone_no !== undefined && data.phone_no !== null) {
      if (typeof data.phone_no !== "string" || data.phone_no.trim() === "") {
        errors.push("phone_no must be a non-empty string if provided");
      }
    }

    if (data.email !== undefined && data.email !== null) {
      if (typeof data.email !== "string" || data.email.trim() === "") {
        errors.push("email must be a non-empty string if provided");
      }
    }

    if (data.address !== undefined && data.address !== null) {
      if (typeof data.address !== "string" || data.address.trim() === "") {
        errors.push("address must be a non-empty string if provided");
      }
    }

    // Validate UUID fields if provided
    if (data.contact_id !== undefined && data.contact_id !== null) {
      if (
        typeof data.contact_id === "string" &&
        !this.isValidUUID(data.contact_id)
      ) {
        errors.push("contact_id must be a valid UUID");
      }
    }

    if (data.order_display !== undefined && data.order_display !== null) {
      if (
        typeof data.order_display !== "string" ||
        data.order_display.trim() === ""
      ) {
        errors.push("order_display must be a non-empty string if provided");
      }
    }

    if (
      data.venue_category_id !== undefined && data.venue_category_id !== null
    ) {
      const categoryValidation = this.validateVenueCategoryId(
        data.venue_category_id,
      );
      if (!categoryValidation.isValid) {
        errors.push(...categoryValidation.errors);
      }
    }

    if (data.attribute_ids !== undefined && data.attribute_ids !== null) {
      const attributeIdsValidation = this.validateAttributeIds(
        data.attribute_ids,
      );
      if (!attributeIdsValidation.isValid) {
        errors.push(...attributeIdsValidation.errors);
      }
    }

    if (
      data.image_featured_id !== undefined && data.image_featured_id !== null &&
      typeof data.image_featured_id !== "string"
    ) {
      errors.push("image_featured_id must be a valid UUID");
    }
    /*
    if (data.gallery_id !== undefined && data.gallery_id !== null) {
      if (typeof data.gallery_id === "string" && !this.isValidUUID(data.gallery_id)) {
        errors.push("gallery_id must be a valid UUID");
      }
    }
    */
    // Validate boolean fields if provided
    if (data.is_active !== undefined) {
      if (
        typeof data.is_active !== "boolean" &&
        typeof data.is_active !== "string" &&
        typeof data.is_active !== "number"
      ) {
        errors.push(
          "is_active must be a boolean, string ('1'/'0'/'true'/'false'), or number (1/0)",
        );
      } else if (
        typeof data.is_active === "string" &&
        data.is_active !== "1" &&
        data.is_active !== "0" &&
        data.is_active.toLowerCase() !== "true" &&
        data.is_active.toLowerCase() !== "false"
      ) {
        errors.push(
          "is_active string value must be '1', '0', 'true', or 'false'",
        );
      } else if (
        typeof data.is_active === "number" &&
        data.is_active !== 1 &&
        data.is_active !== 0
      ) {
        errors.push("is_active number value must be 1 or 0");
      }
    }

    // Validate business hours if provided
    if (data.business_hours !== undefined) {
      const businessHoursValidation = this.validateBusinessHours(
        data.business_hours,
      );
      if (!businessHoursValidation.isValid) {
        errors.push(...businessHoursValidation.errors);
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

    if (data.description !== undefined && data.description !== null) {
      if (
        typeof data.description !== "string" || data.description.trim() === ""
      ) {
        errors.push("description must be a non-empty string if provided");
      }
    }

    if (
      data.location_latitude !== undefined && data.location_latitude !== null
    ) {
      if (
        typeof data.location_latitude !== "string" ||
        data.location_latitude.trim() === ""
      ) {
        errors.push("location_latitude must be a non-empty string if provided");
      }
    }

    if (
      data.location_longitude !== undefined && data.location_longitude !== null
    ) {
      if (
        typeof data.location_longitude !== "string" ||
        data.location_longitude.trim() === ""
      ) {
        errors.push(
          "location_longitude must be a non-empty string if provided",
        );
      }
    }

    if (data.address !== undefined && data.address !== null) {
      if (typeof data.address !== "string" || data.address.trim() === "") {
        errors.push("address must be a non-empty string if provided");
      }
    }

    if (data.phone_no !== undefined && data.phone_no !== null) {
      if (typeof data.phone_no !== "string" || data.phone_no.trim() === "") {
        errors.push("phone_no must be a non-empty string if provided");
      }
    }

    if (data.email !== undefined && data.email !== null) {
      if (typeof data.email !== "string" || data.email.trim() === "") {
        errors.push("email must be a non-empty string if provided");
      }
    }

    if (data.order_display !== undefined && data.order_display !== null) {
      if (
        typeof data.order_display !== "string" ||
        data.order_display.trim() === ""
      ) {
        errors.push("order_display must be a non-empty string if provided");
      }
    }

    // Validate UUID fields if present
    if (data.contact_id !== undefined && data.contact_id !== null) {
      if (
        typeof data.contact_id === "string" &&
        !this.isValidUUID(data.contact_id)
      ) {
        errors.push("contact_id must be a valid UUID");
      }
    }

    if (
      data.venue_category_id !== undefined && data.venue_category_id !== null
    ) {
      const categoryValidation = this.validateVenueCategoryId(
        data.venue_category_id,
      );
      if (!categoryValidation.isValid) {
        errors.push(...categoryValidation.errors);
      }
    }

    if (data.attribute_ids !== undefined && data.attribute_ids !== null) {
      const attributeIdsValidation = this.validateAttributeIds(
        data.attribute_ids,
      );
      if (!attributeIdsValidation.isValid) {
        errors.push(...attributeIdsValidation.errors);
      }
    }

    if (
      data.image_featured_id !== undefined && data.image_featured_id !== null &&
      typeof data.image_featured_id !== "string"
    ) {
      errors.push("image_featured_id must be a valid UUID");
    }

    /*
    if (data.gallery_id !== undefined && data.gallery_id !== null) {
      if (typeof data.gallery_id === "string" && !this.isValidUUID(data.gallery_id)) {
        errors.push("gallery_id must be a valid UUID");
      }
    }
  */
    // Validate boolean fields if present
    if (data.is_active !== undefined) {
      if (
        typeof data.is_active !== "boolean" &&
        typeof data.is_active !== "string" &&
        typeof data.is_active !== "number"
      ) {
        errors.push(
          "is_active must be a boolean, string ('1'/'0'/'true'/'false'), or number (1/0)",
        );
      } else if (
        typeof data.is_active === "string" &&
        data.is_active !== "1" &&
        data.is_active !== "0" &&
        data.is_active.toLowerCase() !== "true" &&
        data.is_active.toLowerCase() !== "false"
      ) {
        errors.push(
          "is_active string value must be '1', '0', 'true', or 'false'",
        );
      } else if (
        typeof data.is_active === "number" &&
        data.is_active !== 1 &&
        data.is_active !== 0
      ) {
        errors.push("is_active number value must be 1 or 0");
      }
    }

    // Validate business hours if provided
    if (data.business_hours !== undefined) {
      const businessHoursValidation = this.validateBusinessHours(
        data.business_hours,
      );
      if (!businessHoursValidation.isValid) {
        errors.push(...businessHoursValidation.errors);
      }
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
    fileName: string,
  ): Promise<{ path: string; url: string; id?: string } | null> {
    try {
      console.log("uploadImage: Starting upload, fileName:", fileName);
      let fileData: File | Blob;

      if (typeof imageData === "string") {
        // Handle base64 data
        console.log("uploadImage: Processing base64 data");
        const base64Data = imageData.replace(/^data:image\/[a-z]+;base64,/, "");
        const bytes = Uint8Array.from(atob(base64Data), (c) => c.charCodeAt(0));
        fileData = new Blob([bytes], { type: "image/jpeg" });
      } else {
        console.log("uploadImage: Processing file/blob data");
        fileData = imageData;
      }

      const uploadFileName = `${Date.now()}-${fileName}`;
      console.log("uploadImage: Uploading with filename:", uploadFileName);

      // Upload to storage
      const { data: uploadData, error: uploadError } = await client.storage
        .from("venue-images")
        .upload(uploadFileName, fileData);

      if (uploadError) {
        console.error("Storage upload error:", uploadError);
        return null;
      }

      console.log("uploadImage: Upload successful, data:", uploadData);

      // Get public URL
      const { data: urlData } = client.storage
        .from("venue-images")
        .getPublicUrl(uploadData.path);

      console.log("uploadImage: Public URL data:", urlData);

      // The upload response already includes the UUID we need!
      const storageId = (uploadData as any).id;
      console.log("uploadImage: Storage ID from upload response:", storageId);

      const result = {
        path: uploadData.path,
        url: urlData.publicUrl,
        id: storageId,
      };

      console.log("uploadImage: Returning result:", result);
      return result;
    } catch (error) {
      console.error("Error uploading image:", error);
      return null;
    }
  }

  // Helper method to get related data separately
  private async getRelatedData(
    client: SupabaseClient,
    venueItem: any,
  ): Promise<any> {
    if (!venueItem) {
      return {
        venue_category: null,
        contact: null,
        image_featured: null,
        attributes: null,
      };
    }

    const promises = [];

    // Get category data (handle both single UUID and array of UUIDs)
    if (venueItem.venue_category_id) {
      if (
        Array.isArray(venueItem.venue_category_id) &&
        venueItem.venue_category_id.length > 0
      ) {
        // Handle array of category IDs
        promises.push(
          client
            .from("venue_categories")
            .select("id, name")
            .in("id", venueItem.venue_category_id)
            .then(({ data, error }) => ({
              venue_categories: error ? [] : data,
            })),
        );
      } else if (typeof venueItem.venue_category_id === "string") {
        // Handle single category ID (backward compatibility)
        promises.push(
          client
            .from("venue_categories")
            .select("id, name")
            .eq("id", venueItem.venue_category_id)
            .single()
            .then(({ data, error }) => ({
              venue_categories: error ? [] : [data],
            })),
        );
      } else {
        promises.push(Promise.resolve({ venue_categories: [] }));
      }
    } else {
      promises.push(Promise.resolve({ venue_categories: [] }));
    }

    // Get attribute data (handle both single UUID and array of UUIDs)
    if (venueItem.attribute_ids) {
      if (
        Array.isArray(venueItem.attribute_ids) &&
        venueItem.attribute_ids.length > 0
      ) {
        // Handle array of attribute IDs
        promises.push(
          client
            .from("venue_general_attributes")
            .select("id, type, value")
            .in("id", venueItem.attribute_ids)
            .then(({ data, error }) => ({ attributes: error ? [] : data })),
        );
      } else if (typeof venueItem.attribute_ids === "string") {
        // Handle single attribute ID (backward compatibility)
        promises.push(
          client
            .from("venue_general_attributes")
            .select("id, type, value")
            .eq("id", venueItem.attribute_ids)
            .single()
            .then(({ data, error }) => ({ attributes: error ? [] : [data] })),
        );
      } else {
        promises.push(Promise.resolve({ attributes: [] }));
      }
    } else {
      promises.push(Promise.resolve({ attributes: [] }));
    }

    // Get contact data
    if (venueItem.contact_id) {
      promises.push(
        client
          .from("contacts")
          .select("id, first_name, last_name, phone_no, email")
          .eq("id", venueItem.contact_id)
          .single()
          .then(({ data, error }) => ({ contact: error ? null : data })),
      );
    } else {
      promises.push(Promise.resolve({ contact: null }));
    }

    // Get image data from storage
    if (venueItem.image_featured_id) {
      promises.push(
        (async () => {
          try {
            // Try to access storage.objects table using correct schema
            const adminClient = SupabaseAdmin.initialize();
            const { data, error } = await adminClient
              .schema("storage")
              .from("objects")
              .select("id, name, metadata")
              .eq("id", venueItem.image_featured_id)
              .single();

            if (error) {
              console.error(
                "getRelatedData: Error querying storage objects:",
                error,
              );
              // Try to list files in the bucket to find the one with matching ID
              const { data: files, error: listError } = await adminClient
                .storage
                .from("venue-images")
                .list("", {
                  limit: 1000,
                  offset: 0,
                });

              if (!listError && files) {
                // Find file where the metadata contains our UUID or the filename contains our UUID
                const matchingFile = files.find((file) => {
                  return file.id === venueItem.image_featured_id ||
                    file.name.includes(venueItem.image_featured_id);
                });

                if (matchingFile) {
                  return { image_featured: matchingFile };
                }
              }

              console.log(
                "getRelatedData: Could not find file for UUID:",
                venueItem.image_featured_id,
              );
              return {
                image_featured: null,
                image_error: "Image file not found",
              };
            }

            return { image_featured: data };
          } catch (err) {
            console.error("getRelatedData: Exception querying storage:", err);
            return {
              image_featured: null,
              image_error: err instanceof Error ? err.message : String(err),
            };
          }
        })(),
      );
    } else {
      promises.push(Promise.resolve({ image_id: null }));
    }

    const results = await Promise.all(promises);
    return Object.assign({}, ...results);
  }

  // Helper method to enrich news data with computed fields
  private async enrichVenueData(
    client: SupabaseClient,
    venueItem: any,
    uploadedImagePath?: string,
  ): Promise<VenueResponseData> {
    const enriched: VenueResponseData = { ...venueItem };

    // Get related data
    const relatedData = await this.getRelatedData(client, venueItem);

    // Add venue_category_title(s) - handle both single and multiple categories
    if (
      relatedData.venue_categories && relatedData.venue_categories.length > 0
    ) {
      // Add individual category titles as an array
      enriched.venue_category_titles = relatedData.venue_categories.map((
        cat: any,
      ) => cat.name);
    }

    // Add attribute_name(s) - handle both single and multiple attributes
    if (relatedData.attributes && relatedData.attributes.length > 0) {
      // Add individual attribute names as an array
      enriched.attribute_names = relatedData.attributes.map((attr: any) =>
        attr.type + " " + attr.value
      );
      // Add full attribute objects for detailed information
      /*enriched.attributes = relatedData.attributes.map((attr: any) => ({
        id: attr.id,
        name: attr.type
      }));*/
    }

    // Add image_url (construct from storage path)
    if (uploadedImagePath) {
      // For just-uploaded images, use the provided path
      const supabaseUrl = Deno.env.get("SUPABASE_URL");
      enriched.image_url =
        `${supabaseUrl}/storage/v1/object/public/venue-images/${uploadedImagePath}`;
    } else if (
      venueItem.image_featured_id && relatedData.image_featured?.name
    ) {
      // image_featured_id is a UUID, use the name from storage objects table
      const supabaseUrl = Deno.env.get("SUPABASE_URL");
      enriched.image_url =
        `${supabaseUrl}/storage/v1/object/public/venue-images/${relatedData.image_featured.name}`;
    } else if (venueItem.image_featured_id && relatedData.image_error) {
      // Add error information if image lookup failed
      enriched.image_error = relatedData.image_error;
    }

    // Add contact_name
    if (relatedData.contact?.first_name) {
      enriched.contact_name = `${relatedData.contact.first_name} ${
        relatedData.contact.last_name || ""
      }`.trim();
    }

    return enriched;
  }

  // Helper method to get all subcategory IDs for a given parent category
  private async getAllSubcategoryIds(
    client: SupabaseClient,
    parentCategoryId: string,
  ): Promise<string[]> {
    try {
      console.log("DEBUG: Getting subcategories for parent:", parentCategoryId);

      // Get all categories to build the hierarchy
      const { data: allCategories, error } = await client
        .from("venue_categories")
        .select("id, parent_id")
        .is("deleted_at", null);

      if (error || !allCategories) {
        console.error("Error fetching categories for hierarchy:", error);
        return [];
      }

      // Find all descendants recursively
      const getAllDescendants = (parentId: string): string[] => {
        const children = allCategories.filter((cat) =>
          cat.parent_id === parentId
        );
        let descendants = children.map((child) => child.id);

        // Recursively get grandchildren
        children.forEach((child) => {
          descendants = [...descendants, ...getAllDescendants(child.id)];
        });

        return descendants;
      };

      const subcategoryIds = getAllDescendants(parentCategoryId);
      console.log("DEBUG: Found subcategory IDs:", subcategoryIds);

      return subcategoryIds;
    } catch (error) {
      console.error("Error in getAllSubcategoryIds:", error);
      return [];
    }
  }

  // Helper method to get venues by category id
  private async getVenuesByCategoryId(client: any, categoryId: string): Promise<any[]> {
    const { data: venues, error } = await client
      .from("venues")
      .select("*")
      .contains("venue_category_id", [categoryId])
      .is("deleted_at", null);
  
    if (error) {
      throw error;
    }

    return venues;
  }

  // Core API methods
  override async get(id?: string, _req?: Request): Promise<Response> {
    this.logAction("VenuesAPI GET", { id });

    const { client } = await AuthenticationService.authenticate(_req!);

    this.logAction(typeof client);

    // Extract query parameters from the request URL
    let venueCategoryId: string | null = null;
    let includeSubcategories = false;
    let attributeIds: string | null = null;
    let searchTerm: string | null = null;
    let limit = 20; // Default limit
    let offset = 0; // Default offset
    let page: number | null = 1;
    let categoryId: string | null = null;

    if (_req) {
      const url = new URL(_req.url);
      venueCategoryId = url.searchParams.get("venue_category_id");
      const includeSubcategoriesParam = url.searchParams.get(
        "include_subcategories",
      );
      attributeIds = url.searchParams.get("attribute_ids");
      searchTerm = url.searchParams.get("search");

      // Handle include_subcategories parameter (defaults to true for better UX)
      includeSubcategories = includeSubcategoriesParam !== "false" &&
        includeSubcategoriesParam !== "0";

      console.log("DEBUG: Raw URL parameters:", {
        venue_category_id: venueCategoryId,
        include_subcategories: includeSubcategoriesParam,
        attribute_ids: attributeIds,
        search: searchTerm,
        limit: url.searchParams.get("limit"),
        offset: url.searchParams.get("offset"),
        page: url.searchParams.get("page"),
        fullUrl: _req.url,
      });

      // Parse pagination parameters
      const limitParam = url.searchParams.get("limit");
      const offsetParam = url.searchParams.get("offset");
      const pageParam = url.searchParams.get("page");
      categoryId = url.searchParams.get("category_id");
      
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
      venueCategoryId,
      includeSubcategories,
      attributeIds,
      searchTerm,
      limit,
      offset,
      page,
    });

    if (id) {
      console.log(`API: Fetching venue with id: ${id}`);
      return client
        .from("venues")
        .select(`*`)
        .eq("id", id)
        .is("deleted_at", null)
        .single()
        .then(async ({ data, error }) => {
          if (error) {
            return ResponseService.error(
              "Error fetching venue",
              error.code,
              400,
              error,
              ResponseType.API,
            );
          }

          console.log("Raw single venue data from database:", data);

          if (!data) {
            return ResponseService.error(
              "Venue not found",
              "NOT_FOUND",
              404,
              undefined,
              ResponseType.API,
            );
          }

          const enrichedData = await this.enrichVenueData(client, data);

          return ResponseService.success(
            enrichedData,
            200,
            undefined,
            ResponseType.API,
          );
        });
    }

    if (categoryId) {
      console.log(`API: Fetching venues by category id: ${categoryId}`);
      const venues = await this.getVenuesByCategoryId(client, categoryId);
      return ResponseService.success(venues, 200, undefined, ResponseType.API);
    }

    // Build base query for counting total items
    let countQuery = client
      .from("venues")
      .select("*", { count: "exact", head: true })
      .is("deleted_at", null);

    // Build query for fetching multiple venues items
    let query = client
      .from("venues")
      .select(`*`)
      .is("deleted_at", null);

    // Add venue_category_id filter if provided (with optional subcategories)
    if (venueCategoryId) {
      console.log(
        "DEBUG: Adding category filter:",
        venueCategoryId,
        "includeSubcategories:",
        includeSubcategories,
      );

      if (includeSubcategories) {
        // Get all subcategory IDs
        const subcategoryIds = await this.getAllSubcategoryIds(
          client,
          venueCategoryId,
        );

        // Include the parent category itself plus all subcategories
        const allCategoryIds = [venueCategoryId, ...subcategoryIds];
        console.log("DEBUG: Filtering by category IDs:", allCategoryIds);

        // Use PostgreSQL array overlap operator && for filtering
        // This will match venues where the venue_category_id array contains any of the target categories
        query = query.overlaps("venue_category_id", allCategoryIds);
        countQuery = countQuery.overlaps("venue_category_id", allCategoryIds);
      } else {
        // Only exact category match - use PostgreSQL array contains operator
        query = query.contains("venue_category_id", [venueCategoryId]);
        countQuery = countQuery.contains("venue_category_id", [
          venueCategoryId,
        ]);
      }
    }

    // Add attribute_ids filter if provided
    if (attributeIds) {
      console.log("DEBUG: Adding attribute_ids filter:", attributeIds);

      // Parse attribute_ids - can be a single UUID or comma-separated UUIDs
      let attributeIdsArray: string[] = [];
      if (attributeIds.includes(",")) {
        attributeIdsArray = attributeIds.split(",").map((id) => id.trim())
          .filter((id) => id.length > 0);
      } else {
        attributeIdsArray = [attributeIds.trim()];
      }

      console.log("DEBUG: Filtering by attribute IDs:", attributeIdsArray);

      // Use PostgreSQL array overlap operator && for filtering
      // This will match venues where the attribute_ids array contains any of the target attributes
      query = query.overlaps("attribute_ids", attributeIdsArray);
      countQuery = countQuery.overlaps("attribute_ids", attributeIdsArray);
    }

    // Add search filter if provided
    if (searchTerm) {
      console.log("DEBUG: Adding search filter:", searchTerm);

      // Simple approach: Search in name field first, then extend if needed
      const searchPattern = `%${searchTerm}%`;
      console.log("DEBUG: Search pattern:", searchPattern);

      // Method 1: Try PostgreSQL text search syntax
      try {
        // Using proper PostgREST syntax for OR conditions
        query = query.or(
          `name.ilike.${searchPattern},description.ilike.${searchPattern}`,
        );
        countQuery = countQuery.or(
          `name.ilike.${searchPattern},description.ilike.${searchPattern}`,
        );
        console.log("DEBUG: PostgREST OR search applied");
      } catch (error) {
        console.error(
          "DEBUG: PostgREST OR failed, trying simple name search:",
          error,
        );

        // Fallback: Simple name search
        query = query.ilike("name", searchPattern);
        countQuery = countQuery.ilike("name", searchPattern);
        console.log("DEBUG: Fallback to simple name search");
      }
    }

    // Log the current operation
    const logParams: string[] = [];
    if (venueCategoryId) {
      const categoryParam = includeSubcategories
        ? `venue_category_id: ${venueCategoryId} (with subcategories)`
        : `venue_category_id: ${venueCategoryId} (exact match)`;
      logParams.push(categoryParam);
    }
    if (attributeIds) logParams.push(`attribute_ids: ${attributeIds}`);
    if (searchTerm) logParams.push(`search: "${searchTerm}"`);
    logParams.push(`limit: ${limit}, offset: ${offset}`);

    if (logParams.length > 0) {
      console.log(`API: Fetching venues with ${logParams.join(", ")}`);
    } else {
      console.log(
        `API: Fetching all venues with pagination (limit: ${limit}, offset: ${offset})`,
      );
    }

    // Get total count first
    console.log("DEBUG: Executing count query...");
    const countResult = await countQuery;
    console.log("DEBUG: Count query result:", countResult);
    const totalCount = countResult.count || 0;

    // Apply pagination and execute main query
    console.log("DEBUG: Executing main query with range:", {
      offset,
      end: offset + limit - 1,
    });
    return query
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1)
      .then(async ({ data, error }) => {
        if (error) {
          console.log("DEBUG: Query error:", error);
          return ResponseService.error(
            "Error fetching venues",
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
                hasPrevious: offset > 0,
              },
              filters: {
                venue_category_id: venueCategoryId,
                include_subcategories: includeSubcategories,
                attribute_ids: attributeIds,
                search: searchTerm,
              },
            },
            ResponseType.API,
          );
        }

        // Enrich all news items
        const enrichedData = await Promise.all(
          data.map(async (venueItem: any) => {
            console.log("Processing venueItem:", venueItem);
            if (!venueItem) {
              console.log("venueItem is null or undefined");
              return null;
            }
            return await this.enrichVenueData(client, venueItem);
          }),
        );

        // Filter out null values
        const validEnrichedData = enrichedData.filter((item) => item !== null);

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
              hasPrevious: offset > 0,
            },
            filters: {
              venue_category_id: venueCategoryId,
              include_subcategories: includeSubcategories,
              attribute_ids: attributeIds,
              search: searchTerm,
            },
          },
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

    // Handle image upload if provided
    let imageStoragePath: string | null = null;
    let imageStorageId: string | null = null;
    if (data.image_file || data.image_base64) {
      console.log("API: Image upload detected for POST");
      const imageData = data.image_file || data.image_base64!;
      const fileName = data.image_file instanceof File
        ? data.image_file.name
        : "uploaded-image.jpg";
      const uploadResult = await this.uploadImage(client, imageData, fileName);

      if (uploadResult) {
        imageStoragePath = uploadResult.path;
        imageStorageId = uploadResult.id || null;
        console.log(
          "API: Image uploaded successfully, path:",
          imageStoragePath,
        );
        console.log("API: Image storage ID:", imageStorageId);
      } else {
        console.log("API: Image upload failed");
      }
    }

    // Prepare data for insertion
    const venueData: Partial<VenuesData> = {
      name: data.name?.trim() || undefined,
      description: data.description?.trim() || undefined,
      contact_id: data.contact_id || undefined,
      venue_category_id: data.venue_category_id || undefined,
      attribute_ids: data.attribute_ids || undefined,
      location_latitude: data.location_latitude?.trim() || undefined,
      location_longitude: data.location_longitude?.trim() || undefined,
      phone_no: data.phone_no?.trim() || undefined,
      email: data.email?.trim() || undefined,
      address: data.address?.trim() || undefined,
      order_display: data.order_display || undefined,
      is_active: data.is_active || undefined,
      business_hours: this.processBusinessHours(data.business_hours) ||
        undefined,
      image_featured_id: imageStorageId || data.image_featured_id || undefined,
    };

    console.log("API: Creating new venue", venueData);
    console.log("API: imageStorageId value:", imageStorageId);
    console.log("API: imageStoragePath value:", imageStoragePath);

    return client
      .from("venues")
      .insert(venueData)
      .select()
      .single()
      .then(async ({ data, error }) => {
        if (error) {
          return ResponseService.error(
            "Error creating venue",
            error.code,
            400,
            error,
            ResponseType.API,
          );
        }

        // Enrich the created data to include image_url and other computed fields
        const enrichedData = await this.enrichVenueData(
          client,
          data,
          imageStoragePath || undefined,
        );

        return ResponseService.created(
          enrichedData,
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

    // Handle image upload if provided
    let imageStoragePath: string | null = null;
    let imageStorageId: string | null = null;
    if (data.image_file || data.image_base64) {
      console.log("API: Image upload detected for PUT");
      const imageData = data.image_file || data.image_base64!;
      const fileName = data.image_file instanceof File
        ? data.image_file.name
        : "uploaded-image.jpg";
      const uploadResult = await this.uploadImage(client, imageData, fileName);

      if (uploadResult) {
        imageStoragePath = uploadResult.path;
        imageStorageId = uploadResult.id || null;
        console.log(
          "API: Image uploaded successfully for PUT, path:",
          imageStoragePath,
        );
        console.log("API: Image storage ID for PUT:", imageStorageId);
      } else {
        console.log("API: Image upload failed for PUT");
      }
    }

    // Prepare data for update (only include fields that were sent)
    const venueData: Record<string, any> = {
      updated_at: new Date().toISOString(),
    };

    // Add string fields if provided
    if (data.name !== undefined) {
      venueData.name = data.name ? data.name.trim() : null;
    }
    if (data.description !== undefined) {
      venueData.description = data.description ? data.description.trim() : null;
    }
    if (data.location_latitude !== undefined) {
      venueData.location_latitude = data.location_latitude
        ? data.location_latitude.trim()
        : null;
    }
    if (data.location_longitude !== undefined) {
      venueData.location_longitude = data.location_longitude
        ? data.location_longitude.trim()
        : null;
    }
    if (data.phone_no !== undefined) {
      venueData.phone_no = data.phone_no ? data.phone_no.trim() : null;
    }
    if (data.email !== undefined) {
      venueData.email = data.email ? data.email.trim() : null;
    }
    if (data.address !== undefined) {
      venueData.address = data.address ? data.address.trim() : null;
    }
    if (data.order_display !== undefined && data.order_display !== null) {
      venueData.order_display = data.order_display;
    }

    // Add UUID fields if provided
    if (data.contact_id !== undefined) {
      venueData.contact_id = data.contact_id || null;
    }
    if (data.venue_category_id !== undefined) {
      if (data.venue_category_id) {
        // Normalize to array format for database storage
        venueData.venue_category_id = this.normalizeVenueCategoryId(
          data.venue_category_id,
        );
      } else {
        venueData.venue_category_id = null;
      }
    }
    if (data.attribute_ids !== undefined) {
      if (data.attribute_ids) {
        // Normalize to array format for database storage
        venueData.attribute_ids = this.normalizeAttributeIds(
          data.attribute_ids,
        );
      } else {
        venueData.attribute_ids = null;
      }
    }

    // Add boolean fields if provided
    if (data.is_active !== undefined) {
      venueData.is_active = this.convertBooleanValue(data.is_active);
    }

    if (data.image_featured_id !== undefined) {
      venueData.image_featured_id = data.image_featured_id;
    }

    // Add business hours if provided
    if (data.business_hours !== undefined) {
      try {
        venueData.business_hours = this.processBusinessHours(
          data.business_hours,
        );
      } catch (error) {
        return Promise.resolve(ResponseService.error(
          "Business hours validation failed",
          "VALIDATION_ERROR",
          400,
          { error: error }, // ToDO: Error is of unkown type
          ResponseType.API,
        ));
      }
    }

    // If an image was uploaded, store its UUID in image_featured_id
    if (imageStorageId) {
      venueData.image_featured_id = imageStorageId;
    }

    console.log(`API: Updating venue with id: ${id}`, venueData);

    return client
      .from("venues")
      .update(venueData)
      .eq("id", id)
      .is("deleted_at", null)
      .select()
      .single()
      .then(async ({ data, error }) => {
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
        const enrichedData = await this.enrichVenueData(
          client,
          data,
          imageStoragePath || undefined,
        );

        return ResponseService.success(
          enrichedData,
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
