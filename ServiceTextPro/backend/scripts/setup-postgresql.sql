-- PostgreSQL Database Setup Script
-- Run this after installing PostgreSQL

-- Create database
CREATE DATABASE servicetext_pro;

-- Create user with password
CREATE USER servicetextpro WITH ENCRYPTED PASSWORD 'C58acfd5c!';

-- Grant all privileges on database
GRANT ALL PRIVILEGES ON DATABASE servicetext_pro TO servicetextpro;

-- Connect to the database
\c servicetext_pro

-- Grant schema privileges
GRANT ALL ON SCHEMA public TO servicetextpro;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO servicetextpro;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO servicetextpro;

-- Show success message
\echo '✅ Database setup complete!'
\echo 'Database: servicetext_pro'
\echo 'User: servicetextpro'
\echo 'Password: C58acfd5c!'
