import { ResponseService } from "../../_shared/services/ResponseService.ts";
import { ResponseType } from "../../_shared/services/ErrorsService.ts";
import { Controller } from "../../_shared/controllers/Controller.ts";
import { AuthenticationService } from "../../_shared/services/AuthenticationService.ts";

// Define resource data interface
interface BlankResourceData {
  requiredField: string;
  [key: string]: unknown;
}

export class CategoriesApiController extends Controller<BlankResourceData> {
  // Core API methods
  override async get(id?: string, _req?: Request): Promise<Response> {
    this.logAction('BlankAPI GET', { id });
    
    const {client} = await AuthenticationService.authenticate(_req!);
    
    this.logAction(typeof client);
    
    if (id) {
      console.log(`API: Fetching category with id: ${id}`);
      return client
        .from('categories')
        .select('*')
        .eq('id', id)
        .single()
        .then(({ data, error }) => {
          if (error) {
            return ResponseService.error(
              "Error fetching category",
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
    
    console.log("API: Fetching all categories");
    return client
      .from('categories')
      .select('*')
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (error) {
          return ResponseService.error(
            "Error fetching categories",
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
  
  override post(data: BlankResourceData, _req?: Request): Promise<Response> {
    this.logAction('BlankAPI POST', { data });
    
    // Validate required fields
    if (!data.requiredField) {
      return Promise.resolve(ResponseService.error(
        "Missing required field",
        "MISSING_FIELD",
        400,
        { field: "requiredField" },
        ResponseType.API
      ));
    }
    
    console.log("API: Creating new blank resource", data);
    // Add your custom logic here
    return Promise.resolve(ResponseService.created(
      data,
      "new-blank-api-id",
      ResponseType.API
    ));
  }
  
  override put(id: string, data: BlankResourceData, _req?: Request): Promise<Response> {
    this.logAction('BlankAPI PUT', { id, data });
    
    console.log(`API: Updating blank resource with id: ${id}`);
    // Add your custom logic here
    return Promise.resolve(ResponseService.success(
      { ...data, id, updated: true },
      200,
      undefined,
      ResponseType.API
    ));
  }
  
  override delete(id: string, _req?: Request): Promise<Response> {
    this.logAction('BlankAPI DELETE', { id });
    
    console.log(`API: Deleting blank resource with id: ${id}`);
    // Add your custom logic here
    return Promise.resolve(ResponseService.success(
      { deleted: true, id },
      200,
      undefined,
      ResponseType.API
    ));
  }
}