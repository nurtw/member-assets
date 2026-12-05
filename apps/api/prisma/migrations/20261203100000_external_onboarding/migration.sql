-- Roadmap item 77 (QUESTIONS.md EXT-23, PRD Requirement 12.12): an outside organisation
-- (the Ministry of Transport) adds vehicles and their drivers through the API. Each records
-- which organisation added it. Null for everything an officer added or the migration imported.
ALTER TABLE "vehicle" ADD COLUMN "added_by_api_client_id" UUID;
ALTER TABLE "membership_application" ADD COLUMN "registered_by_api_client_id" UUID;

ALTER TABLE "vehicle" ADD CONSTRAINT "vehicle_added_by_api_client_id_fkey" FOREIGN KEY ("added_by_api_client_id") REFERENCES "api_client"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "membership_application" ADD CONSTRAINT "membership_application_registered_by_api_client_id_fkey" FOREIGN KEY ("registered_by_api_client_id") REFERENCES "api_client"("id") ON DELETE SET NULL ON UPDATE CASCADE;
