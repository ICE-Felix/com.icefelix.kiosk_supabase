# Mommy HAI Backend

A Supabase Edge Functions backend for the Mommy HAI application.

## Project Structure

```
backend/
├── supabase/
│   ├── functions/
│   │   ├── _shared/          # Shared utilities and services
│   │   ├── notifications/    # Notifications API endpoints
│   │   ├── user_notifications/  # User Notifications API endpoints
│   │   ├── contacts/         # Contacts API endpoints
│   │   ├── partners/         # Partners API endpoints
│   │   └── blank/           # Template/example endpoints
│   ├── config.toml          # Supabase configuration
│   └── package.json         # Dependencies
└── README.md
```

## API Endpoints

### Notifications API

The notifications API provides full CRUD operations for managing global notifications with user information integration.

#### Base URL
```
https://your-project.supabase.co/functions/v1/notifications
```

#### Endpoints

- `GET /notifications` - List all global notifications
- `GET /notifications/{id}` - Get a specific notification
- `POST /notifications` - Create a new notification
- `PUT /notifications/{id}` - Update a notification (partial updates supported)
- `DELETE /notifications/{id}` - Soft delete a notification

#### Notification Schema

```json
{
  "id": "uuid",
  "title": "string (required)",
  "body": "string (required)",
  "is_global": "boolean (default: true)",
  "created_by": "uuid (auto-set to current user)",
  "created_by_email": "string (populated from user data)",
  "created_by_name": "string (populated from user metadata)",
  "created_at": "timestamp",
  "updated_at": "timestamp",
  "deleted_at": "timestamp (null for active records)"
}
```

#### Example Requests

**Create Notification:**
```json
POST /notifications
{
  "title": "System Maintenance",
  "body": "Scheduled maintenance will occur tonight from 2-4 AM",
  "is_global": true
}
```

### User Notifications API

The user notifications API manages notification assignments to specific users, supporting both creating new notifications and assigning existing ones.

#### Base URL
```
https://your-project.supabase.co/functions/v1/user_notifications
```

#### Endpoints

- `GET /user_notifications` - List current user's notifications
- `GET /user_notifications/{id}` - Get a specific user notification
- `POST /user_notifications` - Create/assign notification to user
- `PUT /user_notifications/{id}` - Update user notification (partial updates supported)
- `DELETE /user_notifications/{id}` - Soft delete user notification
- `POST /user_notifications/{id}/mark-as-read` - Mark specific notification as read
- `POST /user_notifications/mark-all-as-read` - Mark all user notifications as read

#### User Notification Schema

```json
{
  "id": "uuid",
  "user_id": "uuid",
  "notification_id": "uuid",
  "is_read": "boolean (default: false)",
  "read_at": "timestamp (null if unread)",
  "created_at": "timestamp",
  "updated_at": "timestamp",
  "title": "string (from notification)",
  "body": "string (from notification)",
  "is_global": "boolean (from notification)",
  "created_by": "uuid (from notification)",
  "notification_created_at": "timestamp (from notification)",
  "notification_updated_at": "timestamp (from notification)"
}
```

#### Example Requests

**Create New Notification for User:**
```json
POST /user_notifications
{
  "title": "Welcome Message",
  "body": "Welcome to our platform! Here's how to get started...",
  "is_global": false,
  "user_id": "target-user-uuid",
  "is_read": false
}
```

**Assign Existing Notification to User:**
```json
POST /user_notifications
{
  "notification_id": "existing-notification-uuid",
  "user_id": "target-user-uuid",
  "is_read": false
}
```

### Partners API

The partners API provides full CRUD operations for managing business partners with flexible boolean handling and administrator contact integration.

#### Base URL
```
https://your-project.supabase.co/functions/v1/partners
```

#### Endpoints

- `GET /partners` - List all partners
- `GET /partners/{id}` - Get a specific partner
- `POST /partners` - Create a new partner
- `PUT /partners/{id}` - Update a partner (partial updates supported)
- `DELETE /partners/{id}` - Soft delete a partner

#### Partner Schema

```json
{
  "id": "uuid",
  "company_name": "string (required)",
  "tax_id": "string (required)",
  "registration_number": "string (optional)",
  "address": "string (optional)",
  "bank_account": "string (optional)",
  "bank_name": "string (optional)",
  "administrator_contact_id": "uuid (optional, references contacts table)",
  "is_active": "boolean|string|number (flexible: true/false, '1'/'0', 1/0)",
  "business_email": "string (optional, validated)",
  "orders_email": "string (optional, validated)",
  "administrator_contact": "object (populated from contacts table)",
  "administrator_name": "string (auto-generated from contact)",
  "created_at": "timestamp",
  "updated_at": "timestamp",
  "deleted_at": "timestamp (null for active records)"
}
```

#### Example Requests

**Create Partner:**
```json
POST /partners
{
  "company_name": "Tech Solutions Ltd",
  "tax_id": "123456789",
  "registration_number": "RC123456",
  "address": "123 Business Street, City, Country",
  "bank_account": "1234567890",
  "bank_name": "Business Bank",
  "administrator_contact_id": "contact-uuid-here",
  "is_active": "1",
  "business_email": "info@techsolutions.com",
  "orders_email": "orders@techsolutions.com"
}
```

**Update Partner (partial):**
```json
PUT /partners/{id}
{
  "is_active": false,
  "business_email": "newemail@techsolutions.com"
}
```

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

### Notifications API
- ✅ Full CRUD operations for global notifications
- ✅ User information integration with automatic name/email population
- ✅ Comprehensive validation for notification data
- ✅ Soft delete functionality
- ✅ Authentication via Supabase
- ✅ User-scoped access control (only view own created notifications)

### User Notifications API
- ✅ Dual-mode operation: create new notifications or assign existing ones
- ✅ User-specific notification management
- ✅ Mark as read functionality (individual and bulk)
- ✅ Flattened response structure combining notification and assignment data
- ✅ Comprehensive validation and user existence checking
- ✅ Duplicate assignment prevention
- ✅ Soft delete functionality
- ✅ Authentication via Supabase

### Partners API
- ✅ Full CRUD operations for business partners
- ✅ Flexible boolean handling for `is_active` field (accepts boolean, "1"/"0", or 1/0)
- ✅ Administrator contact integration with automatic name generation
- ✅ Comprehensive validation for business data (tax_id, bank details, emails)
- ✅ UUID validation for contact references
- ✅ Email format validation for business and orders emails
- ✅ Soft delete functionality
- ✅ Partial updates (only specified fields are updated)
- ✅ Authentication via Supabase

### Contacts API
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

The following tables should be created in your Supabase database:

**Notifications Table:**
```sql
create table public.notifications (
  id uuid not null default gen_random_uuid (),
  title text not null,
  body text not null,
  is_global boolean null default true,
  created_by uuid null,
  created_at timestamp with time zone null default now(),
  updated_at timestamp with time zone null,
  deleted_at timestamp with time zone null,
  constraint notifications_pkey primary key (id),
  constraint notifications_created_by_fkey foreign key (created_by) references auth.users (id) on delete set null
) tablespace pg_default;
```

**User Notifications Table:**
```sql
create table public.user_notifications (
  id uuid not null default gen_random_uuid (),
  user_id uuid null,
  notification_id uuid null,
  is_read boolean null default false,
  read_at timestamp with time zone null,
  created_at timestamp with time zone null default now(),
  updated_at timestamp with time zone null,
  deleted_at timestamp with time zone null,
  constraint user_notifications_pkey primary key (id),
  constraint user_notifications_user_id_notification_id_key unique (user_id, notification_id),
  constraint user_notifications_notification_id_fkey foreign key (notification_id) references notifications (id) on delete cascade,
  constraint user_notifications_user_id_fkey foreign key (user_id) references auth.users (id) on delete cascade
) tablespace pg_default;
```

**Partners Table:**
```sql
create table public.partners (
  id uuid not null default gen_random_uuid (),
  company_name text not null,
  tax_id text not null,
  registration_number text null,
  address text null,
  bank_account text null,
  bank_name text null,
  administrator_contact_id uuid null,
  is_active boolean null default true,
  business_email text null,
  orders_email text null,
  created_at timestamp with time zone null default timezone ('utc'::text, now()),
  updated_at timestamp with time zone null default timezone ('utc'::text, now()),
  deleted_at timestamp with time zone null,
  constraint partners_pkey primary key (id),
  constraint partners_administrator_contact_id_fkey foreign key (administrator_contact_id) references contacts (id)
) TABLESPACE pg_default;
```

**Contacts Table:**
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