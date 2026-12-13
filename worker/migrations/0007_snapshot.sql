ALTER TABLE bookings ADD COLUMN request_key TEXT;
ALTER TABLE bookings ADD COLUMN nightly_gel INTEGER;
ALTER TABLE bookings ADD COLUMN nights_count INTEGER;
ALTER TABLE bookings ADD COLUMN total_gel INTEGER;
CREATE UNIQUE INDEX booking_retry ON bookings(guest_id,request_key);
