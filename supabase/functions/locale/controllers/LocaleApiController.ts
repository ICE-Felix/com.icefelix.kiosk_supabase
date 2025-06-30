import { ResponseService } from "../../_shared/services/ResponseService.ts";
import { ResponseType } from "../../_shared/services/ErrorsService.ts";
import { Controller } from "../../_shared/controllers/Controller.ts";
import { AuthenticationService } from "../../_shared/services/AuthenticationService.ts";

// Define resource data interface
interface LocaleResourceData {
  code: string;
  label: string;
  [key: string]: unknown;
}

export class LocaleApiController extends Controller<LocaleResourceData> {
 // Validation method
 private validateLocaleData(data: LocaleResourceData): { isValid: boolean; errors: string[] } {
  const errors: string[] = [];

  // Validate required fields
  if (!data.code || typeof data.code !== 'string' || data.code.trim() === '') {
    errors.push('code is required and must be a non-empty string');
  }

  if (!data.label || typeof data.label !== 'string' || data.label.trim() === '') {
    errors.push('label is required and must be a non-empty string');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

  // Validation method for updates (only validates present fields)
  private validateLocaleDataForUpdate(data: Partial<LocaleResourceData>): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    // Validate code if present
    if (data.code !== undefined) {
      if (!data.code || typeof data.code !== 'string' || data.code.trim() === '') {
        errors.push('code must be a non-empty string');
      }
    }

    // Validate label if present
    if (data.label !== undefined) {
      if (!data.label || typeof data.label !== 'string' || data.label.trim() === '') {
        errors.push('label must be a non-empty string');
      }
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }
  // Core API methods
  override async get(id?: string, _req?: Request): Promise<Response> {
    this.logAction("LocaleAPI GET", { id });

    const { client } = await AuthenticationService.authenticate(_req!);

    this.logAction(typeof client);

    if (id) {
      console.log(`API: Fetching locale with id: ${id}`);
      return client
        .from("locale")
        .select('*')
        .eq('id', id)
        .is("deleted_at", null)
        .single()
        .then(({ data, error }) => {
          if (error) {
            return ResponseService.error(
              "Error fetching locale",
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

    console.log("API: Fetching all locale");
    return client
      .from('locale')
      .select('*')
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (error) {
          return ResponseService.error(
            "Error fetching locale",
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
  
    override async post(data: LocaleResourceData, _req?: Request): Promise<Response> {
      this.logAction('LocaleAPI POST', { data });
      
      // Validate locale data
      const validation = this.validateLocaleData(data);
      if (!validation.isValid) {
        return Promise.resolve(ResponseService.error(
          "Validation failed",
          "VALIDATION_ERROR",
          400,
          { errors: validation.errors },
          ResponseType.API
        ));
      }

      const {client} = await AuthenticationService.authenticate(_req!);
      
      // Prepare data for insertion (trim strings and handle nulls)
      const localeData = {
        code: data.code.trim(),
        label: data.label.trim()
      };
      
      console.log("API: Creating new locale", localeData);
      
      return client
        .from('locale')
        .insert(localeData)
        .select()
        .single()
        .then(({ data, error }) => {
          if (error) {
            return ResponseService.error(
              "Error creating locale",
              error.code,
              400,
              error,
              ResponseType.API
            );
          }
          return ResponseService.created(
            data,
            data.id,
            ResponseType.API
          );
        });
    }

 override async put(id: string, data: Partial<LocaleResourceData>, _req?: Request): Promise<Response> {
    this.logAction('LocaleAPI PUT', { id, data });
    
    // Validate locale data (only validates present fields)
    const validation = this.validateLocaleDataForUpdate(data);
    if (!validation.isValid) {
      return Promise.resolve(ResponseService.error(
        "Validation failed",
        "VALIDATION_ERROR",
        400,
        { errors: validation.errors },
        ResponseType.API
      ));
    }

    const {client} = await AuthenticationService.authenticate(_req!);
    
    // Prepare data for update (only include fields that were sent)
    const localeData: Record<string, any> = {
      updated_at: new Date().toISOString()
    };

    // Only add fields that were provided in the request
    if (data.code !== undefined) {
      localeData.code = data.code.trim();
    }
    
    if (data.label !== undefined) {
      localeData.label = data.label.trim();
    }
    
    console.log(`API: Updating locale with id: ${id}`, localeData);
    
    return client
      .from('locale')
      .update(localeData)
      .eq('id', id)
      .is('deleted_at', null)
      .select()
      .single()
      .then(({ data, error }) => {
        if (error) {
          return ResponseService.error(
            "Error updating locale",
            error.code,
            400,
            error,
            ResponseType.API
          );
        }
        return ResponseService.success(
          data,
          200,
          undefined,
          ResponseType.API
        );
      });
  }
  
  override delete(id: string, _req?: Request): Promise<Response> {
    this.logAction('LocaleAPI DELETE', { id });
    
    console.log(`API: Deleting locale resource with id: ${id}`);
    // Add your custom logic here
    return Promise.resolve(ResponseService.success(
      { deleted: true, id },
      200,
      undefined,
      ResponseType.API
    ));
  }
}