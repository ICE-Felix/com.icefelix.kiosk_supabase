# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- Complete Contacts API implementation with full CRUD operations
- Input validation for contact data with detailed error messages
- Email format validation using regex
- Support for partial updates (PUT requests only update provided fields)
- Soft delete functionality using `deleted_at` timestamp
- Proper authentication integration via AuthenticationService
- Comprehensive error handling and response formatting
- Database integration with Supabase client
- Contact schema validation for required fields (`first_name`, `last_name`)
- Optional field validation for `phone_no` and `email`
- String trimming and null value handling
- Automatic `updated_at` timestamp management

### Changed
- Updated ContactsApiController interface from generic `BlankResourceData` to specific `ContactsData`
- Modified PUT method to accept `Partial<ContactsData>` for selective field updates
- Enhanced validation to distinguish between create and update operations

### Technical Details
- Implemented proper TypeScript interfaces matching database schema
- Added separate validation methods for create vs update operations
- Integrated with shared services (ResponseService, AuthenticationService, ErrorsService)
- Proper error codes and HTTP status management
- Database queries with proper filtering for soft-deleted records

### Database Schema
- Created `public.contacts` table with UUID primary key
- Added required fields: `first_name`, `last_name`
- Added optional fields: `phone_no`, `email`
- Implemented soft delete with `deleted_at` timestamp
- Auto-managed timestamps for `created_at` and `updated_at` 