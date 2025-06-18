# Mommy HAI Backend

A Supabase Edge Functions backend for the Mommy HAI application.

## Project Structure

```
backend/
├── supabase/
│   ├── functions/
│   │   ├── _shared/          # Shared utilities and services
│   │   ├── contacts/         # Contacts API endpoints
│   │   └── blank/           # Template/example endpoints
│   ├── config.toml          # Supabase configuration
│   └── package.json         # Dependencies
└── README.md
```

## API Endpoints

### Contacts API

The contacts API provides full CRUD operations for managing contacts.

#### Base URL
```
https://your-project.supabase.co/functions/v1/contacts
```

#### Endpoints

- `GET /contacts` - List all contacts
- `GET /contacts/{id}` - Get a specific contact
- `POST /contacts` - Create a new contact
- `PUT /contacts/{id}` - Update a contact (partial updates supported)
- `DELETE /contacts/{id}` - Soft delete a contact

#### Contact Schema

```json
{
  "id": "uuid",
  "first_name": "string (required)",
  "last_name": "string (required)", 
  "phone_no": "string (optional)",
  "email": "string (optional, validated)",
  "created_at": "timestamp",
  "updated_at": "timestamp",
  "deleted_at": "timestamp (null for active records)"
}
```

#### Example Requests

**Create Contact:**
```json
POST /contacts
{
  "first_name": "John",
  "last_name": "Doe",
  "phone_no": "+1234567890",
  "email": "john.doe@example.com"
}
```

**Update Contact (partial):**
```json
PUT /contacts/{id}
{
  "email": "newemail@example.com"
}
```

## Features

- ✅ Full CRUD operations
- ✅ Input validation with detailed error messages
- ✅ Email format validation
- ✅ Soft delete functionality
- ✅ Partial updates (only specified fields are updated)
- ✅ Authentication via Supabase
- ✅ Proper error handling and responses

## Development

### Prerequisites
- Node.js 18+
- Supabase CLI
- Access to a Supabase project

### Setup
1. Install dependencies:
   ```bash
   cd supabase
   npm install
   ```

2. Configure Supabase:
   ```bash
   supabase init
   supabase login
   supabase link --project-ref your-project-ref
   ```

3. Deploy functions:
   ```bash
   supabase functions deploy
   ```

### Database Schema

The contacts table should be created in your Supabase database:

```sql
create table public.contacts (
  id uuid not null default gen_random_uuid (),
  first_name text not null,
  last_name text not null,
  phone_no text null,
  email text null,
  created_at timestamp with time zone null default timezone ('utc'::text, now()),
  updated_at timestamp with time zone null default timezone ('utc'::text, now()),
  deleted_at timestamp with time zone null,
  constraint contacts_pkey primary key (id)
) TABLESPACE pg_default;
```

## Testing

Use the included Postman collection or test with curl:

```bash
# Create a contact
curl -X POST https://your-project.supabase.co/functions/v1/contacts \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer your-token" \
  -d '{"first_name": "John", "last_name": "Doe"}'
``` 