CREATE DATABASE IF NOT EXISTS emergency_system;
USE emergency_system;

CREATE TABLE IF NOT EXISTS users (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role VARCHAR(30) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS emergencies (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    type VARCHAR(50) NOT NULL,
    description TEXT,
    severity VARCHAR(20),
    status VARCHAR(30) DEFAULT 'REPORTED',
    latitude DOUBLE,
    longitude DOUBLE,
    building VARCHAR(100),
    floor VARCHAR(30),
    room VARCHAR(100),
    reported_by BIGINT,
    verified_by BIGINT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    verified_at TIMESTAMP NULL,
    resolution_requested_at TIMESTAMP NULL,
    resolution_note VARCHAR(1000),
    resolved_at TIMESTAMP NULL,
    FOREIGN KEY (reported_by) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS emergency_events (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    emergency_id BIGINT NOT NULL,
    status VARCHAR(30) NOT NULL,
    actor_id BIGINT NOT NULL,
    actor_role VARCHAR(30) NOT NULL,
    message VARCHAR(2000) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (emergency_id) REFERENCES emergencies(id),
    FOREIGN KEY (actor_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS campus_nodes (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    building VARCHAR(100),
    floor INT,
    latitude DOUBLE,
    longitude DOUBLE,
    node_type VARCHAR(50)
);

CREATE TABLE IF NOT EXISTS campus_edges (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    source_node BIGINT NOT NULL,
    destination_node BIGINT NOT NULL,
    distance DOUBLE,
    blocked BOOLEAN DEFAULT FALSE,
    danger_level VARCHAR(20) DEFAULT 'LOW',
    FOREIGN KEY (source_node) REFERENCES campus_nodes(id),
    FOREIGN KEY (destination_node) REFERENCES campus_nodes(id)
);

CREATE TABLE IF NOT EXISTS alerts (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    emergency_id BIGINT,
    message TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (emergency_id) REFERENCES emergencies(id)
);
